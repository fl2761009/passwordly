import { scryptAsync } from "@noble/hashes/scrypt.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import type {
	AuthUser,
	IdentityPort,
	Role,
	Session,
} from "@/lib/ports/identity";
import type { RawUser, UsersSource } from "./users-source";

const LEGACY_SALT = "app-salt-v1";
const SESSION_KEY = "pocketly.session";

function publicView(u: RawUser): AuthUser {
	return {
		username: u.username,
		displayName: u.displayName || u.username,
		role: (u.role === "admin" ? "admin" : "user") as Role,
		banned: !!u.banned,
	};
}

async function verifyPassword(
	password: string,
	user: RawUser,
): Promise<boolean> {
	if (!password || !user.hash) return false;

	// scrypt — те же параметры, что в api-auth/auth/passwords.js:
	// scryptSync(password, salt, 64) с дефолтами Node (N=16384, r=8, p=1).
	// salt в users.json — hex-строка, Node её UTF-8-кодирует; @noble делает то же.
	if (user.algo === "scrypt" && user.salt) {
		try {
			const actual = await scryptAsync(
				utf8ToBytes(password),
				utf8ToBytes(user.salt),
				{ N: 16384, r: 8, p: 1, dkLen: 64 },
			);
			return bytesToHex(actual) === user.hash;
		} catch {
			return false;
		}
	}

	// legacy SHA-256("app-salt-v1:<username>:<password>") с trim, как в passwords.js
	if (typeof user.hash === "string" && user.hash.length === 64 && !user.salt) {
		const input = `${LEGACY_SALT}:${user.username.trim()}:${password.trim()}`;
		const digest = sha256(utf8ToBytes(input));
		return bytesToHex(digest) === user.hash;
	}

	return false;
}

function readStoredUsername(): string | null {
	try {
		const raw = localStorage.getItem(SESSION_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		return typeof parsed?.username === "string" ? parsed.username : null;
	} catch {
		return null;
	}
}

function writeStoredUsername(username: string): void {
	try {
		localStorage.setItem(SESSION_KEY, JSON.stringify({ username }));
	} catch {
		// private mode / quota — игнорируем
	}
}

function clearStoredUsername(): void {
	try {
		localStorage.removeItem(SESSION_KEY);
	} catch {
		// ignore
	}
}

export class StaticIdentityAdapter implements IdentityPort {
	constructor(private source: UsersSource) {}

	async login(username: string, password: string): Promise<Session> {
		const users = await this.source.loadUsers();
		const lc = username.trim().toLowerCase();
		const user = users.find((u) => u.username.toLowerCase() === lc);
		if (!user) throw new Error("Неверный логин или пароль");
		if (!(await verifyPassword(password, user))) {
			throw new Error("Неверный логин или пароль");
		}
		if (user.banned) throw new Error("Аккаунт забанен");

		writeStoredUsername(user.username);
		return { token: null, user: publicView(user) };
	}

	async restore(): Promise<Session | null> {
		const stored = readStoredUsername();
		if (!stored) return null;

		try {
			const users = await this.source.loadUsers();
			const user = users.find(
				(u) => u.username.toLowerCase() === stored.toLowerCase(),
			);
			// truth — из git: если юзера удалили или забанили, сессия сбрасывается
			if (!user || user.banned) {
				clearStoredUsername();
				return null;
			}
			return { token: null, user: publicView(user) };
		} catch {
			// сеть недоступна — не разлогиниваем, но и не подтверждаем
			return null;
		}
	}

	logout(): void {
		clearStoredUsername();
	}

	async listUsers(): Promise<AuthUser[]> {
		const users = await this.source.loadUsers();
		return users.map(publicView);
	}
	// createUser / updateUser / removeUser — отсутствуют намеренно
}
