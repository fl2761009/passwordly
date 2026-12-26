import type { HybridTicketPayload } from "@pocketly/contracts";
import { base64UrlDecode, base64UrlEncode } from "../utils/base64";

const HEADER_ES256 = { alg: "ES256", typ: "JWT" };
const HEADER_HS256 = { alg: "HS256", typ: "JWT" };

function encodeJson(obj: object): string {
	return base64UrlEncode(new TextEncoder().encode(JSON.stringify(obj)));
}

export async function signTicketES256(
	payload: HybridTicketPayload,
	privateKey: CryptoKey,
): Promise<string> {
	const signingInput = `${encodeJson(HEADER_ES256)}.${encodeJson(payload)}`;

	// Web Crypto ECDSA возвращает raw r||s (не DER) — это ровно то,
	// что ожидает JWS ES256 (RFC 7518).
	const sigBuf = await crypto.subtle.sign(
		{ name: "ECDSA", hash: { name: "SHA-256" } },
		privateKey,
		new TextEncoder().encode(signingInput),
	);

	return `${signingInput}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
}

export async function signTicketHS256(
	payload: HybridTicketPayload,
	secret: string,
): Promise<string> {
	const signingInput = `${encodeJson(HEADER_HS256)}.${encodeJson(payload)}`;

	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);

	const sigBuf = await crypto.subtle.sign(
		"HMAC",
		key,
		new TextEncoder().encode(signingInput),
	);

	return `${signingInput}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
}

export interface DecodedTicket {
	header: { alg: string; typ: string };
	payload: HybridTicketPayload;
	signature: string;
	signingInput: string;
}

export function decodeTicket(token: string): DecodedTicket {
	const parts = token.split(".");
	if (parts.length !== 3) throw new Error("Invalid JWT structure");
	const [h, p, sig] = parts;
	const decoder = new TextDecoder();
	return {
		header: JSON.parse(decoder.decode(base64UrlDecode(h))),
		payload: JSON.parse(decoder.decode(base64UrlDecode(p))),
		signature: sig,
		signingInput: `${h}.${p}`,
	};
}

export async function verifyTicketES256(
	token: string,
	publicKeyJwk: JsonWebKey,
): Promise<boolean> {
	const { signingInput, signature } = decodeTicket(token);
	try {
		const publicKey = await crypto.subtle.importKey(
			"jwk",
			publicKeyJwk,
			{ name: "ECDSA", namedCurve: "P-256" },
			false,
			["verify"],
		);
		return crypto.subtle.verify(
			{ name: "ECDSA", hash: { name: "SHA-256" } },
			publicKey,
			base64UrlDecode(signature),
			new TextEncoder().encode(signingInput),
		);
	} catch {
		return false;
	}
}
