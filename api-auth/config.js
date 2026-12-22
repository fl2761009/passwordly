export const PORT = Number(process.env.PORT || 4001);

export const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

// Legacy salt — только для проверки старых SHA-256 хешей в verifyPassword.
// Не менять, иначе старые юзеры (alice) не залогинятся.
export const LEGACY_SALT = process.env.LEGACY_SALT || "app-salt-v1";

// --- GitHub: storage для tmp/users.json ---
export const GH_TOKEN = process.env.GH_TOKEN || "";
export const GH_REPO = process.env.GH_REPO || "fl2761009/passwordy";
export const GH_BRANCH = process.env.GH_BRANCH || "main";
export const GH_USERS_PATH = process.env.GH_USERS_PATH || "tmp/users.json";

// --- Local backend (dev) ---
export const LOCAL_USERS_PATH = process.env.LOCAL_USERS_PATH || "";

// --- Выбор бэкенда: auto | github | local ---
export const USERS_BACKEND = process.env.USERS_BACKEND || "auto";

// --- Raw URL для чтения users.json (обходит CDN через ?t= в users-store) ---
export const DATA_URLS = {
	users: `https://raw.githubusercontent.com/${GH_REPO}/${GH_BRANCH}/${GH_USERS_PATH}`,
};

// --- GAS (Google Apps Script) — единый канал заявок и доставки паролей ---
// GAS_URL = Web App URL из Apps Script (…/exec)
// GAS_DELIVER_SECRET = DELIVER_SECRET из Apps Script → Project Settings → Script Properties
export const GAS_URL = process.env.GAS_URL || "";
export const GAS_DELIVER_SECRET = process.env.GAS_DELIVER_SECRET || "";
