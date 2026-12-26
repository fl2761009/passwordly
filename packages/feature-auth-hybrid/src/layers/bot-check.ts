export interface BotCheckResult {
	isBotSuspected: boolean;
	flags: string[];
	checks: {
		webdriver: boolean;
		zeroWindow: boolean;
		noLanguages: boolean;
		softwareGpu: boolean;
		noWebGL: boolean;
	};
}

// Сильные сигналы = почти 100% бот. Слабые (software-gpu,
// no-webgl, no-languages) встречаются и у реальных пользователей
// в VM/CI, поэтому isBotSuspected ими не запускается.
const STRONG_SIGNALS = ["webdriver", "zero-window"] as const;

export function checkForBots(): BotCheckResult {
	const checks = {
		webdriver: navigator.webdriver === true,
		zeroWindow: window.outerWidth === 0 || window.outerHeight === 0,
		noLanguages: !navigator.languages || navigator.languages.length === 0,
		softwareGpu: false,
		noWebGL: false,
	};

	try {
		const canvas = document.createElement("canvas");
		const gl = (canvas.getContext("webgl") ||
			canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
		if (gl) {
			const ext = gl.getExtension("WEBGL_debug_renderer_info") as {
				UNMASKED_RENDERER_WEBGL: number;
			} | null;
			if (ext) {
				const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) as
					| string
					| null;
				if (renderer && /SwiftShader|llvmpipe|Software/i.test(renderer)) {
					checks.softwareGpu = true;
				}
			}
		} else {
			checks.noWebGL = true;
		}
	} catch {
		checks.noWebGL = true;
	}

	const flags: string[] = [];
	if (checks.webdriver) flags.push("webdriver");
	if (checks.zeroWindow) flags.push("zero-window");
	if (checks.noLanguages) flags.push("no-languages");
	if (checks.softwareGpu) flags.push("software-gpu");
	if (checks.noWebGL) flags.push("no-webgl");

	const isBotSuspected = (STRONG_SIGNALS as readonly string[]).some((f) =>
		flags.includes(f),
	);

	return { isBotSuspected, flags, checks };
}
