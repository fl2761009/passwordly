import {
	createHash,
	randomBytes,
	scryptSync,
	timingSafeEqual,
} from "node:crypto";
import { LEGACY_SALT } from "../config.js";

const SCRYPT_KEYLEN = 64;

/**
 * Хеширование нового пароля: scrypt + случайная соль (16 байт).
 */
export function hashPassword(password) {
	const salt = randomBytes(16).toString("hex");
	const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
	return { algo: "scrypt", salt, hash };
}

/**
 * Проверка пароля с поддержкой legacy SHA-256.
 */
export function verifyPassword(password, user) {
	if (!user || typeof password !== "string") return false;

	// Современный формат
	if (user.algo === "scrypt" && user.salt && user.hash) {
		const expected = Buffer.from(user.hash, "hex");
		const actual = scryptSync(password, user.salt, expected.length);
		return (
			actual.length === expected.length && timingSafeEqual(actual, expected)
		);
	}

	// Legacy: SHA-256("app-salt-v1:${username}:${password}")
	if (typeof user.hash === "string" && user.hash.length === 64 && !user.salt) {
		// В оригинальном фронте было trim на username и password — повторяем
		const legacy = createHash("sha256")
			.update(
				`${LEGACY_SALT}:${String(user.username).trim()}:${String(password).trim()}`,
			)
			.digest("hex");
		const a = Buffer.from(legacy);
		const b = Buffer.from(user.hash);
		return a.length === b.length && timingSafeEqual(a, b);
	}

	return false;
}

export function isLegacyUser(user) {
	return (
		!user?.algo &&
		!user?.salt &&
		typeof user?.hash === "string" &&
		user.hash.length === 64
	);
}
