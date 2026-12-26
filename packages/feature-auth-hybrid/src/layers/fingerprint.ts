import { bufToHex } from "../utils/base64";

async function getCanvasHash(): Promise<string> {
	try {
		const canvas = document.createElement("canvas");
		canvas.width = 256;
		canvas.height = 64;
		const ctx = canvas.getContext("2d");
		if (!ctx) return "";
		ctx.fillStyle = "#f8f9fa";
		ctx.fillRect(0, 0, 256, 64);
		ctx.fillStyle = "#1a1a1a";
		ctx.font = "16px Arial";
		ctx.fillText("Pocketly fingerprint 🔒", 10, 32);
		ctx.strokeStyle = "#e74c3c";
		ctx.beginPath();
		ctx.arc(200, 32, 20, 0, Math.PI * 2);
		ctx.stroke();
		return canvas.toDataURL();
	} catch {
		return "";
	}
}

function getWebGLInfo(): string {
	try {
		const canvas = document.createElement("canvas");
		const gl = canvas.getContext("webgl") as WebGLRenderingContext | null;
		if (!gl) return "";
		const ext = gl.getExtension("WEBGL_debug_renderer_info") as {
			UNMASKED_VENDOR_WEBGL: number;
			UNMASKED_RENDERER_WEBGL: number;
		} | null;
		if (!ext) return "";
		const vendor = gl.getParameter(ext.UNMASKED_VENDOR_WEBGL);
		const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
		return `${vendor}|${renderer}`;
	} catch {
		return "";
	}
}

/**
 * Детерминированный SHA-256 отпечаток устройства.
 * Стабилен между сессиями, если не менялось железо/браузер.
 */
export async function computeDeviceFingerprint(): Promise<string> {
	const parts = [
		navigator.userAgent,
		navigator.language,
		`${screen.width}x${screen.height}x${screen.colorDepth}`,
		Intl.DateTimeFormat().resolvedOptions().timeZone || "",
		String(navigator.hardwareConcurrency || 0),
		String(navigator.maxTouchPoints || 0),
		getWebGLInfo(),
		await getCanvasHash(),
	];

	const message = parts.join("||");
	const buf = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(message),
	);
	return bufToHex(buf);
}
