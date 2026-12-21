import cors from "cors";
import express from "express";
import { requireAdmin, requireAuth } from "./auth/middleware.js";
import { isLegacyUser, verifyPassword } from "./auth/passwords.js";
import { rateLimit } from "./auth/rate-limit.js";
import { signToken } from "./auth/tokens.js";
import { addUser, loadUsers, usersBackend } from "./auth/users-store.js";
import { GH_TOKEN, JWT_SECRET, PORT } from "./config.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

// --- Предупреждения при старте ---
console.log(`[api-auth] users backend: ${usersBackend}`);
if (usersBackend === "github" && !GH_TOKEN) {
	console.warn(
		"[api-auth] GH_TOKEN не задан — админка не сможет записывать users.json на GitHub",
	);
}
if (usersBackend === "local") {
	console.log(
		"[api-auth] local mode: чтение/запись идут в локальный tmp/users.json (нужен для dev)",
	);
}
if (JWT_SECRET === "dev-secret-change-me") {
	console.warn(
		"[api-auth] JWT_SECRET не задан — используется dev-секрет. Задайте JWT_SECRET в env",
	);
}

// --- Логин ---
const loginLimiter = rateLimit({ windowMs: 60_000, max: 20 });

app.post("/api/auth/token", loginLimiter, async (req, res) => {
	try {
		const rawUsername = req.body?.username;
		const password = req.body?.password;
		if (!rawUsername || !password) {
			return res.status(400).json({ error: "username and password required" });
		}
		const username = String(rawUsername).trim();

		const users = await loadUsers();
		const user = users.find(
			(u) => u.username.toLowerCase() === username.toLowerCase(),
		);

		if (!user || !verifyPassword(password, user)) {
			return res.status(401).json({ error: "Invalid credentials" });
		}

		if (isLegacyUser(user)) {
			console.warn(
				`[api-auth] user "${user.username}" still uses legacy SHA-256 password — consider migrating`,
			);
		}

		const token = signToken(user);
		res.json({
			token,
			user: {
				username: user.username,
				displayName: user.displayName,
				role: user.role || "user",
			},
		});
	} catch (err) {
		console.error("[api-auth] /token error:", err);
		res.status(500).json({ error: "Internal error" });
	}
});

// --- Профиль ---
app.get("/api/auth/profile", requireAuth, async (req, res) => {
	try {
		const users = await loadUsers();
		const user = users.find((u) => u.username === req.user.sub);
		if (!user) return res.status(401).json({ error: "User not found" });
		res.json({
			user: {
				username: user.username,
				displayName: user.displayName,
				role: user.role || "user",
			},
		});
	} catch (err) {
		console.error("[api-auth] /profile error:", err);
		res.status(500).json({ error: "Internal error" });
	}
});

// --- Админ: добавить пользователя ---
app.post("/api/admin/users", requireAdmin, async (req, res) => {
	try {
		const { username, displayName, password, role } = req.body || {};
		const created = await addUser({ username, displayName, password, role });
		res.status(201).json({ user: created });
	} catch (err) {
		const status = err.status || 400;
		console.error("[api-auth] /admin/users error:", err.message);
		res.status(status).json({ error: err.message });
	}
});

// --- Админ: список пользователей (без хешей!) ---
app.get("/api/admin/users", requireAdmin, async (_req, res) => {
	try {
		const users = await loadUsers();
		res.json({
			users: users.map((u) => ({
				username: u.username,
				displayName: u.displayName,
				role: u.role || "user",
			})),
		});
	} catch (err) {
		console.error("[api-auth] GET /admin/users error:", err);
		res.status(500).json({ error: "Internal error" });
	}
});

// --- Health ---
app.get("/health", (_req, res) =>
	res.json({
		service: "api-auth",
		status: "ok",
		usersBackend,
	}),
);

app.listen(PORT, () => {
	console.log(`[api-auth] running on http://localhost:${PORT}`);
});
