import cors from "cors";
import express from "express";
import { requireAdmin, requireAuth } from "./auth/middleware.js";
import { verifyPassword } from "./auth/passwords.js";
import { rateLimit } from "./auth/rate-limit.js";
import { signToken } from "./auth/tokens.js";
import {
	addUser,
	loadUsers,
	publicView,
	removeUser,
	updateUser,
	usersBackend,
} from "./auth/users-store.js";
import { GH_TOKEN, JWT_SECRET, PORT } from "./config.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

// --- Предупреждения при старте ---
console.log(`[api-auth] users backend: ${usersBackend}`);
if (usersBackend === "github" && !GH_TOKEN) {
	console.warn(
		"[api-auth] GH_TOKEN не задан — админка не сможет записывать users.json на GitHub; accept/reject заявок отключены",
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

		if (user.banned) {
			return res.status(403).json({ error: "Account banned" });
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
// requireAuth уже подтянул свежие role/name и проверил бан
app.get("/api/auth/profile", requireAuth, (req, res) => {
	res.json({
		user: {
			username: req.user.sub,
			displayName: req.user.name,
			role: req.user.role,
		},
	});
});

// --- Админ: добавить пользователя ---
app.post("/api/admin/users", requireAdmin, async (req, res) => {
	try {
		const { username, displayName, password, role } = req.body || {};
		const created = await addUser({ username, displayName, password, role });
		res.status(201).json({ user: created });
	} catch (err) {
		const status = err.status || 400;
		console.error("[api-auth] POST /admin/users error:", err.message);
		res.status(status).json({ error: err.message });
	}
});

// --- Админ: список пользователей (без хешей, с флагом banned) ---
app.get("/api/admin/users", requireAdmin, async (_req, res) => {
	try {
		const users = await loadUsers();
		res.json({ users: users.map(publicView) });
	} catch (err) {
		console.error("[api-auth] GET /admin/users error:", err);
		res.status(500).json({ error: "Internal error" });
	}
});

// --- Админ: удалить пользователя ---
app.delete("/api/admin/users/:username", requireAdmin, async (req, res) => {
	try {
		const removed = await removeUser(req.params.username);
		res.json({ user: removed });
	} catch (err) {
		console.error(
			"[api-auth] DELETE /admin/users/:username error:",
			err.message,
		);
		res.status(err.status || 500).json({ error: err.message });
	}
});

// --- Админ: обновить пользователя (role / banned) ---
app.patch("/api/admin/users/:username", requireAdmin, async (req, res) => {
	try {
		const updated = await updateUser(req.params.username, req.body || {});
		res.json({ user: updated });
	} catch (err) {
		console.error(
			"[api-auth] PATCH /admin/users/:username error:",
			err.message,
		);
		res.status(err.status || 500).json({ error: err.message });
	}
});

// --- Админ: отклонить заявку ---
app.post(
	"/api/admin/join-requests/:id/reject",
	requireAdmin,
	async (req, res) => {
		try {
			const id = Number(req.params.id);
			if (!Number.isInteger(id) || id <= 0) {
				return res.status(400).json({ error: "invalid issue id" });
			}
			const reason =
				typeof req.body?.reason === "string" && req.body.reason.trim()
					? req.body.reason.trim()
					: "Rejected.";
			await closeIssue(id, reason);
			res.json({ ok: true });
		} catch (err) {
			console.error("[api-auth] reject join-request error:", err.message);
			res.status(err.status || 500).json({ error: err.message });
		}
	},
);

// --- Health ---
app.get("/health", (_req, res) =>
	res.json({
		service: "api-auth",
		status: "ok",
		usersBackend,
		capabilities: {
			write: usersBackend === "github" && !!GH_TOKEN,
			joinRequests: {
				list: true,
				resolve: !!GH_TOKEN,
			},
		},
	}),
);

app.listen(PORT, () => {
	console.log(`[api-auth] running on http://localhost:${PORT}`);
});
