import { extractToken, verifyToken } from "./tokens.js";
import { loadUsers } from "./users-store.js";

export async function requireAuth(req, res, next) {
	const token = extractToken(req);
	if (!token) return res.status(401).json({ error: "No token provided" });
	try {
		req.user = verifyToken(token);
	} catch {
		return res.status(401).json({ error: "Invalid or expired token" });
	}

	try {
		const users = await loadUsers();
		const u = users.find((x) => x.username === req.user.sub);
		if (!u) return res.status(401).json({ error: "User not found" });
		if (u.banned) return res.status(403).json({ error: "Account banned" });
		// роль и имя — свежие, не из потенциально устаревшего JWT
		req.user.role = u.role || "user";
		req.user.name = u.displayName || u.username;
	} catch (err) {
		console.error("[api-auth] requireAuth store error:", err);
		return res.status(500).json({ error: "Internal error" });
	}

	next();
}

export function requireAdmin(req, res, next) {
	requireAuth(req, res, () => {
		if (req.user?.role !== "admin") {
			return res.status(403).json({ error: "Admin only" });
		}
		next();
	});
}
