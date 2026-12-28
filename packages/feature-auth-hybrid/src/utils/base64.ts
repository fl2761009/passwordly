/**
 * Утилиты base64/base64url для Web Crypto и JWT-подписи.
 *
 * Тип возврата base64UrlDecode — Uint8Array<ArrayBuffer>, а не
 * generic Uint8Array<ArrayBufferLike>. В TS 5.7+ Uint8Array стал
 * generic, и crypto.subtle.verify()/importKey() требуют именно
 * ArrayBuffer-backed BufferSource — SharedArrayBuffer не подходит.
 * new Uint8Array(new ArrayBuffer(...)) даёт нужный тип.
 */

/** ArrayBuffer → hex-строка (lowercase, 2 символа на байт). */
export function bufToHex(buf: ArrayBuffer): string {
	const view = new Uint8Array(buf);
	let hex = "";
	for (let i = 0; i < view.length; i++) {
		hex += view[i].toString(16).padStart(2, "0");
	}
	return hex;
}

/** Uint8Array → base64url без padding. */
export function base64UrlEncode(input: Uint8Array): string {
	let binary = "";
	for (let i = 0; i < input.length; i++) {
		binary += String.fromCharCode(input[i]);
	}
	return btoa(binary)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

/** base64url → Uint8Array (ArrayBuffer-backed, для Web Crypto). */
export function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
	const pad = "===".slice((input.length + 3) % 4);
	const base64 = input.replace(/-/g, "+").replace(/_/g, "/") + pad;
	const binary = atob(base64);
	const buffer = new ArrayBuffer(binary.length);
	const bytes = new Uint8Array(buffer);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}
