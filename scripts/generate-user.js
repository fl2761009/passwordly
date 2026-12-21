// Usage: node scripts/generate-user.js <username> <password> [displayName] [role]
// Выводит JSON-запись для tmp/users.json (scrypt, совместимо с api-auth)
import { randomBytes, scryptSync } from "node:crypto";

const [, , username, password, displayName = username, role = "user"] =
	process.argv;

if (!username || !password) {
	console.error(
		"Usage: node scripts/generate-user.js <username> <password> [displayName] [role]",
	);
	process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");

console.log(
	JSON.stringify(
		{
			username,
			displayName,
			role,
			algo: "scrypt",
			salt,
			hash,
		},
		null,
		2,
	),
);
