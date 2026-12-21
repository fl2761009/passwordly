import jwt from "jsonwebtoken";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config.js";

export function signToken(user) {
	return jwt.sign(
		{
			sub: user.username,
			role: user.role || "user",
			name: user.displayName || user.username,
		},
		JWT_SECRET,
		{ expiresIn: JWT_EXPIRES_IN },
	);
}

export function verifyToken(token) {
	return jwt.verify(token, JWT_SECRET);
}

export function extractToken(req) {
	const auth = req.headers.authorization;
	if (!auth || !auth.startsWith("Bearer ")) return null;
	return auth.slice(7);
}
