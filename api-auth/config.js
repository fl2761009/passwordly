import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

export const PORT = Number(process.env.PORT || 4001);

export const GITHUB_RAW_BASE_URL =
	process.env.GITHUB_RAW_BASE_URL ||
	"https://raw.githubusercontent.com/fl2761009/passwordly/main";

export const DATA_URLS = {
	users: `${GITHUB_RAW_BASE_URL}/tmp/users.json`,
};

// --- Хранилище пользователей ---
// auto   — github если задан GH_TOKEN, иначе local
// github — принудительно GitHub (Raw + Contents API)
// local  — принудительно локальный файл (удобно для dev)
export const USERS_BACKEND = process.env.USERS_BACKEND || "auto";

// Путь к локальному users.json. По умолчанию — <repo>/tmp/users.json
// (config.js лежит в api-auth/, поэтому ../tmp/users.json от него)
export const LOCAL_USERS_PATH = process.env.LOCAL_USERS_PATH || "";

// --- GitHub Contents API (для записи users.json из админки) ---
export const GH_TOKEN = process.env.GH_TOKEN || "";
export const GH_REPO = process.env.GH_REPO || "fl2761009/passwordly";
export const GH_BRANCH = process.env.GH_BRANCH || "main";
export const GH_USERS_PATH = process.env.GH_USERS_PATH || "tmp/users.json";

// --- JWT ---
export const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

// --- Legacy-соль (для старых SHA-256 записей) ---
export const LEGACY_SALT = "app-salt-v1";

dotenv.config({
	path: fileURLToPath(new URL("./.env", import.meta.url)),
});
