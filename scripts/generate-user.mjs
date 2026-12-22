import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";

const GAS_URL = process.env.GAS_URL;
const DELIVER_SECRET = process.env.GAS_DELIVER_SECRET;

function generatePassword(length = 12) {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
	const bytes = randomBytes(length);
	let out = "";
	for (let i = 0; i < length; i++) {
		out += alphabet[bytes[i] % alphabet.length];
	}
	return out;
}

function buildUser(username, password, role, displayName) {
	const salt = randomBytes(16).toString("hex");
	// scryptSync(password, salt, 64) — дефолты Node: N=16384, r=8, p=1, dkLen=64.
	// В static-адаптере (@noble/hashes) параметры явно: N:16384, r:8, p:1, dkLen:64.
	// Должны совпадать, иначе юзер не залогинится.
	const hash = scryptSync(password, salt, 64).toString("hex");
	return {
		username,
		displayName: displayName || username,
		role: role === "admin" ? "admin" : "user",
		algo: "scrypt",
		salt,
		hash,
	};
}

async function deliver(nickname, password) {
	if (!GAS_URL || !DELIVER_SECRET) {
		console.warn(
			"\n[!] GAS_URL или GAS_DELIVER_SECRET не заданы — пароль НЕ отправлен на email.",
		);
		console.warn(
			"    Задай их в .env в корне репы (GAS_URL, GAS_DELIVER_SECRET) или через $env:.",
		);
		return false;
	}
	const res = await fetch(GAS_URL, {
		method: "POST",
		headers: { "Content-Type": "text/plain" }, // без preflight
		body: JSON.stringify({
			secret: DELIVER_SECRET,
			action: "deliver",
			nickname,
			password,
		}),
	});
	if (!res.ok) {
		console.error(`[gas] HTTP ${res.status}`);
		return false;
	}
	const data = await res.json();
	if (data.error) {
		console.error(`[gas] ${data.error}`);
		return false;
	}
	console.log(`[gas] пароль отправлен на email заявки ${nickname}`);
	return true;
}

const [, , username, roleArg, displayArg] = process.argv;

if (!username || !/^[a-z0-9_.-]{3,32}$/i.test(username)) {
	console.error(
		"Usage: node scripts/generate-user.js <username> [user|admin] [displayName]",
	);
	console.error("Пример: node scripts/generate-user.js testuser3 user");
	process.exit(1);
}

const role = roleArg === "admin" ? "admin" : "user";
const displayName = displayArg || username;
const password = generatePassword();
const record = buildUser(username, password, role, displayName);

console.log("\n=== Вставь эту запись в tmp/users.json (в массив) ===\n");
console.log(JSON.stringify(record, null, 2));
console.log(`\nПароль (уйдёт на email): ${password}\n`);

const ok = await deliver(username, password);
if (!ok) {
	console.log(
		"\n[!] Автодоставка не сработала. Передай пароль юзеру вручную или почини env.\n",
	);
}
