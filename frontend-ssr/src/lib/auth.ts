/**
 * API-клиент для аутентификации.
 * Все запросы идут через gateway (/api/auth/*, /api/admin/*).
 * Прямого доступа к GitHub Raw из браузера больше нет.
 */

const AUTH_BASE =
	process.env.NEXT_PUBLIC_AUTH_BASE_URL || "http://localhost:4000";

const TOKEN_KEY = "pocketly.auth.token";
const USER_KEY = "pocketly.auth.user";

export interface AuthUser {
	username: string;
	displayName: string;
	role: "user" | "admin";
}

export interface LoginResponse {
	token: string;
	user: AuthUser;
}

// --- storage (localStorage, POC) ---

export function getToken(): string | null {
	if (typeof window === "undefined") return null;
	return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
	if (typeof window === "undefined") return null;
	const raw = window.localStorage.getItem(USER_KEY);
	if (!raw) return null;
	try {
		return JSON.parse(raw) as AuthUser;
	} catch {
		return null;
	}
}

export function setSession(token: string, user: AuthUser): void {
	if (typeof window === "undefined") return;
	window.localStorage.setItem(TOKEN_KEY, token);
	window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
	if (typeof window === "undefined") return;
	window.localStorage.removeItem(TOKEN_KEY);
	window.localStorage.removeItem(USER_KEY);
}

// --- helpers ---

async function parseError(res: Response): Promise<string> {
	try {
		const data = await res.json();
		return data.error || `HTTP ${res.status}`;
	} catch {
		return `HTTP ${res.status}`;
	}
}

function authHeaders(): Record<string, string> {
	const token = getToken();
	return token ? { Authorization: `Bearer ${token}` } : {};
}

// --- endpoints ---

export async function login(
	username: string,
	password: string,
): Promise<LoginResponse> {
	const res = await fetch(`${AUTH_BASE}/api/auth/token`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ username, password }),
	});
	if (!res.ok) throw new Error(await parseError(res));
	const data = (await res.json()) as LoginResponse;
	setSession(data.token, data.user);
	return data;
}

export async function fetchProfile(): Promise<AuthUser> {
	const res = await fetch(`${AUTH_BASE}/api/auth/profile`, {
		headers: authHeaders(),
	});
	if (!res.ok) {
		clearSession();
		throw new Error(await parseError(res));
	}
	const data = await res.json();
	return data.user as AuthUser;
}

export async function createUser(input: {
	username: string;
	displayName?: string;
	password: string;
	role?: "user" | "admin";
}): Promise<AuthUser> {
	const res = await fetch(`${AUTH_BASE}/api/admin/users`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...authHeaders(),
		},
		body: JSON.stringify(input),
	});
	if (!res.ok) throw new Error(await parseError(res));
	const data = await res.json();
	return data.user as AuthUser;
}

export async function listUsers(): Promise<AuthUser[]> {
	const res = await fetch(`${AUTH_BASE}/api/admin/users`, {
		headers: authHeaders(),
	});
	if (!res.ok) throw new Error(await parseError(res));
	const data = await res.json();
	return data.users as AuthUser[];
}
