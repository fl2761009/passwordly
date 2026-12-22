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
	// В оригинальном фронте было trim на username и password — повторяем
	if (typeof user.hash === "string" && user.hash.length === 64 && !user.salt) {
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

/**
 * Генератор временного пароля для accept-flow.
 * Без похожих символов (0/O, 1/l/I) — чтобы не путать при ручном вводе.
 * Используется в server-режиме (POST /api/admin/join-requests/:nickname/accept),
 * если админ не передал свой пароль.
 */
export function generatePassword(length = 12) {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
	const bytes = randomBytes(length);
	let out = "";
	for (let i = 0; i < length; i++) {
		out += alphabet[bytes[i] % alphabet.length];
	}
	return out;
}
