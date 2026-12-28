import type { AuthUser } from "./ports/identity";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export const DEFAULT_CENTER: [number, number] = [55.7558, 37.6173];

export interface GeoPin {
	id: number;
	username: string;
	displayName: string;
	lat: number;
	lng: number;
	statusText: string;
	expiresAt: number;
	createdAt: string;
}

export interface CreatePinInput {
	lat: number;
	lng: number;
	statusText: string;
}

let currentHybridToken: string | null = null;

export function setHybridToken(token: string | null) {
	currentHybridToken = token;
}

export function timeRemaining(expiresAt: number): string {
	const diff = expiresAt - Date.now();
	if (diff <= 0) return "Истекла";
	const hours = Math.floor(diff / (1000 * 60 * 60));
	const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
	return hours > 0 ? `${hours}ч ${mins}м` : `${mins}м`;
}

function userHeaders(user: AuthUser | null): Record<string, string> {
	if (!user) return {};
	return {
		"x-username": encodeURIComponent(user.username),
		"x-display-name": encodeURIComponent(user.displayName),
	};
}

async function parseError(res: Response): Promise<string> {
	try {
		const data = await res.json();
		return data.error || `HTTP ${res.status}`;
	} catch {
		return `HTTP ${res.status}`;
	}
}

export async function fetchPins(user: AuthUser | null): Promise<GeoPin[]> {
	const res = await fetch(`${API_BASE}/api/geo/pins`, {
		headers: userHeaders(user),
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	const data = await res.json();
	return data.pins || [];
}

export async function createPin(
	user: AuthUser,
	input: CreatePinInput,
): Promise<GeoPin> {
	const res = await fetch(`${API_BASE}/api/geo/pins`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...userHeaders(user),
		},
		body: JSON.stringify(input),
	});
	if (!res.ok) throw new Error(await parseError(res));
	return res.json();
}

export async function deleteMyPin(user: AuthUser): Promise<void> {
	const res = await fetch(`${API_BASE}/api/geo/pins/my`, {
		method: "DELETE",
		headers: userHeaders(user),
	});
	if (!res.ok) throw new Error(await parseError(res));
}

export async function reportPin(
	user: AuthUser,
	pinId: number,
	reason: string,
): Promise<void> {
	const res = await fetch(`${API_BASE}/api/geo/safety/report`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...userHeaders(user),
		},
		body: JSON.stringify({ pinId, reason }),
	});
	if (!res.ok) throw new Error(await parseError(res));
}

export async function blockUser(
	user: AuthUser,
	blockedUsername: string,
): Promise<void> {
	const res = await fetch(`${API_BASE}/api/geo/safety/block`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...userHeaders(user),
		},
		body: JSON.stringify({ blockedUsername }),
	});
	if (!res.ok) throw new Error(await parseError(res));
}
