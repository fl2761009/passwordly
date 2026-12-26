import type { HybridPassport, HybridTicketPayload } from "@pocketly/contracts";
import { checkForBots } from "./layers/bot-check";
import { loadOrCreateIdentity } from "./layers/crypto-identity";
import { computeDeviceFingerprint } from "./layers/fingerprint";
import { signTicketES256, signTicketHS256 } from "./layers/ticket";
import { solvePowAsync } from "./utils/pow";

const UUID_STORAGE_KEY = "pocketly.hybrid.uuid";

export interface PipelineOptions {
	runPow?: boolean;
	strictBot?: boolean;
	powZeros?: number;
	ticketTtlSeconds?: number;
}

const DEFAULT_OPTIONS: Required<PipelineOptions> = {
	runPow: true,
	strictBot: false,
	powZeros: 4,
	ticketTtlSeconds: 60 * 60 * 24 * 7,
};

export function createProvisionalPassport(): HybridPassport {
	let sessionUuid = "";
	try {
		sessionUuid = localStorage.getItem(UUID_STORAGE_KEY) || "";
		if (!sessionUuid) {
			sessionUuid = crypto.randomUUID();
			localStorage.setItem(UUID_STORAGE_KEY, sessionUuid);
		}
	} catch {
		sessionUuid = crypto.randomUUID();
	}

	const now = Math.floor(Date.now() / 1000);

	return {
		token: "",
		sub: sessionUuid,
		fp: "",
		trustScore: 40,
		iat: now,
		exp: now + DEFAULT_OPTIONS.ticketTtlSeconds,
		isBotSuspected: false,
		hasIndexedDB: true,
		hasWebGL: true,
		flags: [],
		keyPair: null,
		publicKeyJwk: null,
	};
}

export async function upgradePassport(
	options: PipelineOptions = {},
): Promise<HybridPassport> {
	const opts = { ...DEFAULT_OPTIONS, ...options };

	try {
		console.debug("[hybrid-auth] upgrade: start");

		// Stage 1: anti-bot (sync)
		console.debug("[hybrid-auth] upgrade: stage 1 — bot check");
		const bot = checkForBots();
		console.debug(
			`[hybrid-auth] upgrade: bot check done, flags=${bot.flags.join(",") || "none"}`,
		);

		// Stage 2: fingerprint (async)
		console.debug("[hybrid-auth] upgrade: stage 2 — fingerprint");
		let fp: string;
		try {
			fp = await computeDeviceFingerprint();
			console.debug(
				`[hybrid-auth] upgrade: fingerprint done (${fp.slice(0, 16)}…)`,
			);
		} catch (err) {
			throw new Error(
				`[stage 2 fingerprint] ${err instanceof Error ? err.message : String(err)}`,
			);
		}

		// Stage 3: crypto identity (IDB)
		console.debug("[hybrid-auth] upgrade: stage 3 — crypto identity");
		let identity: Awaited<ReturnType<typeof loadOrCreateIdentity>>;
		try {
			identity = await loadOrCreateIdentity();
			console.debug(
				`[hybrid-auth] upgrade: identity done source=${identity.source} hasIdb=${identity.hasIndexedDB} firstCreation=${identity.isFirstCreation}`,
			);
		} catch (err) {
			throw new Error(
				`[stage 3 identity] ${err instanceof Error ? err.message : String(err)}`,
			);
		}

		if (opts.strictBot && bot.isBotSuspected) {
			throw new Error(`Bot suspected: ${bot.flags.join(", ")}`);
		}

		// Stage 4a: PoW (only on first creation, in Worker)
		let powNonce: number | undefined;
		if (opts.runPow && identity.isFirstCreation) {
			console.debug("[hybrid-auth] upgrade: stage 4a — PoW");
			try {
				const pow = await solvePowAsync(fp, opts.powZeros);
				powNonce = pow.nonce;
				console.debug(
					`[hybrid-auth] upgrade: PoW done nonce=${pow.nonce} iters=${pow.iterations} elapsed=${Math.round(pow.elapsedMs)}ms`,
				);
			} catch (err) {
				throw new Error(
					`[stage 4a pow] ${err instanceof Error ? err.message : String(err)}`,
				);
			}
		}

		let trustScore = 100;
		if (bot.isBotSuspected) trustScore -= 30;
		if (bot.checks.noWebGL) trustScore -= 20;
		if (bot.checks.softwareGpu) trustScore -= 15;
		if (!identity.hasIndexedDB) trustScore -= 15;
		if (identity.source === "localstorage") trustScore -= 10;
		trustScore = Math.max(0, Math.min(100, trustScore));

		const now = Math.floor(Date.now() / 1000);
		const payload: HybridTicketPayload = {
			sub: identity.cryptoId,
			fp,
			trustScore,
			iat: now,
			exp: now + opts.ticketTtlSeconds,
			sessionUuid: identity.sessionUuid,
			jwk: identity.publicKeyJwk || {},
			powNonce,
			botFlags: bot.isBotSuspected ? bot.flags : undefined,
		};

		// Stage 4b: sign
		console.debug("[hybrid-auth] upgrade: stage 4b — sign");
		let token: string;
		try {
			token = identity.keyPair
				? await signTicketES256(payload, identity.keyPair.privateKey)
				: await signTicketHS256(payload, identity.sessionUuid);
			console.debug(
				`[hybrid-auth] upgrade: sign done alg=${identity.keyPair ? "ES256" : "HS256"}`,
			);
		} catch (err) {
			throw new Error(
				`[stage 4b sign] ${err instanceof Error ? err.message : String(err)}`,
			);
		}

		console.debug("[hybrid-auth] upgrade: complete");

		return {
			token,
			sub: identity.cryptoId,
			fp,
			trustScore,
			iat: payload.iat,
			exp: payload.exp,
			isBotSuspected: bot.isBotSuspected,
			hasIndexedDB: identity.hasIndexedDB,
			hasWebGL: !bot.checks.noWebGL,
			flags: bot.flags,
			keyPair: identity.keyPair,
			publicKeyJwk: identity.publicKeyJwk,
			powNonce,
		};
	} catch (err) {
		// Пробрасываем с понятной ошибкой — она попадёт в useAuth.error
		// → в data-error на бейдже → в тест
		console.error("[hybrid-auth] upgrade failed:", err);
		throw err;
	}
}

export async function runAuthPipeline(
	options: PipelineOptions = {},
): Promise<HybridPassport> {
	return upgradePassport(options);
}
