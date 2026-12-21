import { execSync } from "node:child_process";

export default async function globalTeardown() {
	if (process.platform === "win32") {
		const ports = [3000, 3001, 3002, 4000, 4001, 4002];
		for (const port of ports) {
			try {
				const output = execSync(
					`netstat -ano | findstr :${port} | findstr LISTENING`,
					{
						encoding: "utf8",
						stdio: ["ignore", "pipe", "ignore"],
					},
				);
				for (const line of output.trim().split(/\r?\n/)) {
					const pid = line.trim().split(/\s+/).pop();
					if (pid && /^\d+$/.test(pid)) {
						execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" });
					}
				}
			} catch {
				// Порт уже свободен
			}
		}
	}

	await new Promise((r) => setTimeout(r, 200));
	process.exit(0);
}
