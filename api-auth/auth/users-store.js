import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	DATA_URLS,
	GH_BRANCH,
	GH_REPO,
	GH_TOKEN,
	GH_USERS_PATH,
	LOCAL_USERS_PATH,
	USERS_BACKEND,
} from "../config.js";
import { hashPassword } from "./passwords.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_LOCAL_PATH = path.resolve(__dirname, "../../tmp/users.json");

const LOCAL_PATH = LOCAL_USERS_PATH || DEFAULT_LOCAL_PATH;

function resolveBackend() {
	if (USERS_BACKEND === "github") return "github";
	if (USERS_BACKEND === "local") return "local";
	return GH_TOKEN ? "github" : "local"; // auto
}

export const usersBackend = resolveBackend();

// ------------------------------------------------------------------
// Local backend
// ------------------------------------------------------------------

async function readLocal() {
	const raw = await fs.readFile(LOCAL_PATH, "utf8");
	return JSON.parse(raw);
}

async function writeLocalAtomic(users) {
	const tmp = `${LOCAL_PATH}.tmp-${process.pid}-${Date.now()}`;
	const content = `${JSON.stringify(users, null, 2)}\n`;
	await fs.writeFile(tmp, content, "utf8");
	await fs.rename(tmp, LOCAL_PATH); // атомарная замена
}

// Простая in-process очередь, чтобы два параллельных POST'а не перетёрли файл
let writeChain = Promise.resolve();
function withLock(fn) {
	const next = writeChain.then(fn, fn);
	writeChain = next.catch(() => {});
	return next;
}

// ------------------------------------------------------------------
// GitHub backend
// ------------------------------------------------------------------

const GH_API = "https://api.github.com";

function ghHeaders() {
	const h = {
		Accept: "application/vnd.github+json",
		"Content-Type": "application/json",
	};
	if (GH_TOKEN) h.Authorization = `Bearer ${GH_TOKEN}`;
	return h;
}

async function readFromRaw() {
	const res = await fetch(`${DATA_URLS.users}?t=${Date.now()}`, {
		cache: "no-store",
	});
	if (!res.ok) throw new Error(`Failed to load users: ${res.status}`);
	return res.json();
}

async function readFromContents() {
	if (!GH_TOKEN) {
		throw new Error("GH_TOKEN is required for admin operations");
	}
	const url = `${GH_API}/repos/${GH_REPO}/contents/${GH_USERS_PATH}?ref=${GH_BRANCH}`;
	const res = await fetch(url, { headers: ghHeaders() });
	if (!res.ok) {
		const body = await res.text();
		throw new Error(`GH read failed: ${res.status} ${body}`);
	}
	const data = await res.json();
	const json = Buffer.from(data.content, "base64").toString("utf8");
	return { users: JSON.parse(json), sha: data.sha };
}

async function writeToContents(users, sha, message) {
	const content = Buffer.from(`${JSON.stringify(users, null, 2)}\n`).toString(
		"base64",
	);
	const url = `${GH_API}/repos/${GH_REPO}/contents/${GH_USERS_PATH}`;
	const res = await fetch(url, {
		method: "PUT",
		headers: ghHeaders(),
		body: JSON.stringify({
			message,
			content,
			sha,
			branch: GH_BRANCH,
		}),
	});
	if (!res.ok) {
		const body = await res.text();
		const err = new Error(`GH write failed: ${res.status} ${body}`);
		err.status = res.status;
		throw err;
	}
	return res.json();
}

// ------------------------------------------------------------------
// Публичный интерфейс
// ------------------------------------------------------------------

/**
 * Читает текущий список пользователей (с хешами).
 * В режиме github — через Raw (обходит CDN через ?t=).
 * В режиме local — с диска.
 */
export async function loadUsers() {
	if (usersBackend === "local") return readLocal();
	return readFromRaw();
}

function validateNewUser({ username, password }) {
	if (!username || !/^[a-z0-9_.-]{3,32}$/i.test(username)) {
		throw Object.assign(
			new Error("Username must be 3-32 chars: letters, digits, _ . -"),
			{ status: 400 },
		);
	}
	if (typeof password !== "string" || password.length < 6) {
		throw Object.assign(new Error("Password must be at least 6 characters"), {
			status: 400,
		});
	}
}

function buildUserRecord({ username, displayName, password, role }) {
	const { algo, salt, hash } = hashPassword(password);
	return {
		username,
		displayName: displayName?.trim() || username,
		role: role === "admin" ? "admin" : "user",
		algo,
		salt,
		hash,
	};
}

function publicView(u) {
	return {
		username: u.username,
		displayName: u.displayName,
		role: u.role || "user",
	};
}

/**
 * Добавляет пользователя. Возвращает public-представление (без хеша).
 */
export async function addUser(input) {
	validateNewUser(input);
	const newUser = buildUserRecord(input);

	if (usersBackend === "local") {
		return withLock(async () => {
			const users = await readLocal();
			if (
				users.some(
					(u) => u.username.toLowerCase() === newUser.username.toLowerCase(),
				)
			) {
				throw Object.assign(new Error("Username already exists"), {
					status: 409,
				});
			}
			await writeLocalAtomic([...users, newUser]);
			return publicView(newUser);
		});
	}

	// GitHub backend: retry один раз на 409 (кто-то успел закоммитить)
	for (let attempt = 0; attempt < 2; attempt++) {
		const { users, sha } = await readFromContents();

		if (
			users.some(
				(u) => u.username.toLowerCase() === newUser.username.toLowerCase(),
			)
		) {
			throw Object.assign(new Error("Username already exists"), {
				status: 409,
			});
		}

		try {
			await writeToContents(
				[...users, newUser],
				sha,
				`chore(users): add ${newUser.username}`,
			);
			return publicView(newUser);
		} catch (err) {
			if (err.status === 409 && attempt === 0) continue;
			throw err;
		}
	}

	throw new Error("Failed to add user after retry");
}
