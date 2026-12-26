import { bufToHex } from "./base64";

export interface PowResult {
	nonce: number;
	hash: string;
	iterations: number;
	elapsedMs: number;
}

const WORKER_SOURCE = `
const bufToHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
self.onmessage = async (e) => {
  const { challenge, zeros, maxIterations } = e.data;
  const encoder = new TextEncoder();
  const target = "0".repeat(zeros);
  const startedAt = performance.now();
  for (let nonce = 0; nonce < maxIterations; nonce++) {
    const buf = await crypto.subtle.digest("SHA-256", encoder.encode(challenge + ":" + nonce));
    const hex = bufToHex(buf);
    if (hex.startsWith(target)) {
      self.postMessage({ nonce, hash: hex, iterations: nonce + 1, elapsedMs: performance.now() - startedAt });
      return;
    }
  }
  self.postMessage({ error: "failed" });
};
`;

const WORKER_TIMEOUT_MS = 5000;

export async function solvePowAsync(
	challenge: string,
	zeros = 4,
	maxIterations = 5_000_000,
): Promise<PowResult> {
	if (typeof Worker !== "undefined") {
		try {
			return await solvePowInWorker(challenge, zeros, maxIterations);
		} catch (err) {
			console.warn(
				"[hybrid-auth] worker PoW failed, falling back to main thread:",
				err instanceof Error ? err.message : err,
			);
		}
	}
	return solvePowMainThread(challenge, zeros, maxIterations);
}

function solvePowInWorker(
	challenge: string,
	zeros: number,
	maxIterations: number,
): Promise<PowResult> {
	return new Promise((resolve, reject) => {
		const blob = new Blob([WORKER_SOURCE], { type: "application/javascript" });
		const url = URL.createObjectURL(blob);
		const worker = new Worker(url);

		let settled = false;
		const cleanup = () => {
			if (settled) return;
			settled = true;
			worker.terminate();
			URL.revokeObjectURL(url);
		};

		// Таймаут — воркер может молча зависнуть (CSP, отсутствие crypto.subtle,
		// или onerror не срабатывает на async ошибках внутри onmessage).
		const timer = setTimeout(() => {
			cleanup();
			reject(new Error(`Worker PoW timeout after ${WORKER_TIMEOUT_MS}ms`));
		}, WORKER_TIMEOUT_MS);

		worker.onmessage = (e: MessageEvent) => {
			clearTimeout(timer);
			cleanup();
			if (e.data?.error) reject(new Error(e.data.error));
			else resolve(e.data as PowResult);
		};
		worker.onerror = (err) => {
			clearTimeout(timer);
			cleanup();
			reject(new Error(err.message || "Worker error"));
		};

		worker.postMessage({ challenge, zeros, maxIterations });
	});
}

async function solvePowMainThread(
	challenge: string,
	zeros: number,
	maxIterations: number,
): Promise<PowResult> {
	const startedAt = performance.now();
	const target = "0".repeat(zeros);
	const encoder = new TextEncoder();

	for (let nonce = 0; nonce < maxIterations; nonce++) {
		const buf = await crypto.subtle.digest(
			"SHA-256",
			encoder.encode(`${challenge}:${nonce}`),
		);
		const hex = bufToHex(buf);
		if (hex.startsWith(target)) {
			return {
				nonce,
				hash: hex,
				iterations: nonce + 1,
				elapsedMs: performance.now() - startedAt,
			};
		}
	}

	throw new Error(`PoW failed after ${maxIterations} iterations`);
}
