export interface RawUser {
	username: string;
	displayName: string;
	role?: string;
	algo?: string;
	salt?: string;
	hash: string;
	banned?: boolean;
}

export interface UsersSource {
	loadUsers(): Promise<RawUser[]>;
}

const GH_REPO = process.env.NEXT_PUBLIC_GH_REPO || "fl2761009/passwordly";
const GH_BRANCH = process.env.NEXT_PUBLIC_GH_BRANCH || "main";
const GH_USERS_PATH = process.env.NEXT_PUBLIC_GH_USERS_PATH || "tmp/users.json";

export const RAW_USERS_URL = `https://raw.githubusercontent.com/${GH_REPO}/${GH_BRANCH}/${GH_USERS_PATH}`;

export class RawUsersSource implements UsersSource {
	async loadUsers(): Promise<RawUser[]> {
		const res = await fetch(`${RAW_USERS_URL}?t=${Date.now()}`, {
			cache: "no-store",
		});
		if (!res.ok) {
			throw new Error(`Не удалось загрузить users.json: ${res.status}`);
		}
		const data = await res.json();
		return Array.isArray(data) ? data : [];
	}
}
