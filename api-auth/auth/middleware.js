import { extractToken, verifyToken } from "./tokens.js";

export function requireAuth(req, res, next) {
	const token = extractToken(req);
	if (!token) return res.status(401).json({ error: "No token provided" });
	try {
		req.user = verifyToken(token);
		next();
	} catch {
		return res.status(401).json({ error: "Invalid or expired token" });
	}
}

export function requireAdmin(req, res, next) {
	requireAuth(req, res, () => {
		if (req.user?.role !== "admin") {
			return res.status(403).json({ error: "Admin only" });
		}
		next();
	});
}
