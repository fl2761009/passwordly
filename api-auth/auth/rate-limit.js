const buckets = new Map();

/**
 * Простой in-memory rate limiter.
 * Для POC достаточно; в прод — redis/express-rate-limit.
 */
export function rateLimit({ windowMs, max }) {
	return (req, res, next) => {
		const key = req.ip || req.socket?.remoteAddress || "unknown";
		const now = Date.now();
		let bucket = buckets.get(key);
		if (!bucket || now > bucket.resetAt) {
			bucket = { count: 0, resetAt: now + windowMs };
			buckets.set(key, bucket);
		}
		bucket.count++;
		if (bucket.count > max) {
			const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
			res.setHeader("Retry-After", String(retryAfter));
			return res.status(429).json({ error: "Too many requests", retryAfter });
		}
		next();
	};
}
