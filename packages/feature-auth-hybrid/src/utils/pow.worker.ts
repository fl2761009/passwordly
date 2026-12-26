/// <reference lib="webworker" />

import { bufToHex } from "./base64";

self.onmessage = async (e: MessageEvent<{ challenge: string; zeros: number; maxIterations: number }>) => {
	const { challenge, zeros, maxIterations } = e.data;
	const encoder = new TextEncoder();
	const target = "0".repeat(zeros);
	const startedAt = performance.now();

	for (let nonce = 0; nonce < maxIterations; nonce++) {
		const buf = await crypto.subtle.digest(
			"SHA-256",
			encoder.encode(`${challenge}:${nonce}`),
		);
		const hex = bufToHex(buf);
		if (hex.startsWith(target)) {
			(self as unknown as DedicatedWorkerGlobalScope).postMessage({
				nonce,
				hash: hex,
				iterations: nonce + 1,
				elapsedMs: performance.now() - startedAt,
			});
			return;
		}
	}

	(self as unknown as DedicatedWorkerGlobalScope).postMessage({
		error: `PoW failed after ${maxIterations} iterations`,
	});
};
