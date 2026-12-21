import { execSync, spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// Разделяем на группы: сначала лёгкий бэкенд, затем Next.js фронтенд
const services = [
	{
		name: "api-auth",
		cwd: resolve(root, "api-auth"),
		delay: 0,
		color: "\x1b[36m",
	},
	{
		name: "api-gateway",
		cwd: resolve(root, "api-gateway"),
		delay: 500,
		color: "\x1b[32m",
	},
	{
		name: "api-main",
		cwd: resolve(root, "api-main"),
		delay: 1000,
		color: "\x1b[33m",
	},
	{
		name: "api-geo",
		cwd: resolve(root, "api-geo"),
		delay: 1500,
		color: "\x1b[37m",
	},
	{
		name: "frontend-ssr",
		cwd: resolve(root, "frontend-ssr"),
		delay: 2500,
		color: "\x1b[35m",
	},
];

const RESET = "\x1b[0m";
const children = [];
let isShuttingDown = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Префикс для каждой строки лога, чтобы не теряться в потоке вывода
function pipeWithPrefix(stream, prefix, target) {
	if (!stream) return;
	let buffer = "";
	stream.on("data", (chunk) => {
		buffer += chunk.toString();
		const lines = buffer.split(/\r?\n/);
		buffer = lines.pop();
		for (const line of lines) {
			if (line.trim()) target.write(`${prefix} ${line}\n`);
		}
	});
}

async function startAll() {
	// Фильтр через аргумент CLI: node scripts/start-all.js api-main frontend-web
	const filter = process.argv.slice(2);
	const toRun = filter.length
		? services.filter((s) => filter.some((f) => s.name.includes(f)))
		: services;

	console.log(
		`[launcher] Запуск сервисов: ${toRun.map((s) => s.name).join(", ")}\n`,
	);

	for (const svc of toRun) {
		if (isShuttingDown) break;
		if (svc.delay > 0) await sleep(svc.delay);

		const prefix = `${svc.color}[${svc.name}]${RESET}`;
		console.log(`${prefix} Инициализация...`);

		const baseNodeOptions = process.env.NODE_OPTIONS || "";
		const nodeOptions = baseNodeOptions.includes("--max-old-space-size")
			? baseNodeOptions
			: `${baseNodeOptions} --max-old-space-size=512`.trim();

		// Передаём команду строкой без массива аргументов, чтобы убрать DEP0190 warning
		const child = spawn("yarn dev", {
			cwd: svc.cwd,
			shell: true,
			stdio: ["ignore", "pipe", "pipe"],
			env: {
				...process.env,
				NODE_OPTIONS: nodeOptions,
				FORCE_COLOR: "1",
			},
		});

		pipeWithPrefix(child.stdout, prefix, process.stdout);
		pipeWithPrefix(child.stderr, prefix, process.stderr);

		children.push({ ...svc, child });
	}
}

function shutdown(exitCode = 0) {
	if (isShuttingDown) return;
	isShuttingDown = true;
	console.log("\n[launcher] Остановка всех процессов и очистка памяти...");

	for (const { name, child } of children) {
		if (!child.pid) continue;
		try {
			if (process.platform === "win32") {
				// Убиваем всё дерево процессов на Windows (/T), чтобы не оставалось зомби
				execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: "ignore" });
			} else {
				child.kill("SIGTERM");
			}
			console.log(`[launcher] Остановлен: ${name}`);
		} catch {
			// Процесс уже завершён
		}
	}

	if (typeof exitCode === "number") {
		process.exit(exitCode);
	}
}

// Обработка всех вариантов завершения (ручной Ctrl+C, закрытие stdin от Playwright и exit)
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
process.on("exit", () => shutdown());

// Playwright закрывает stdin дочернего webServer перед его остановкой — ловим этот момент на Windows
if (process.stdin) {
	process.stdin.resume();
	process.stdin.on("end", () => shutdown(0));
	process.stdin.on("close", () => shutdown(0));
}

startAll();
