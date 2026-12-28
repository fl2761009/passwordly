"use client";

import { useEffect, useState } from "react";

export interface DeviceInfo {
	isMobile: boolean;
	isNative: boolean;
	isMounted: boolean;
}

const MOBILE_BREAKPOINT = 768;

function detectNative(): boolean {
	try {
		const Capacitor = (
			window as unknown as {
				Capacitor?: { isNativePlatform?: () => boolean };
			}
		).Capacitor;
		return typeof Capacitor?.isNativePlatform === "function"
			? Capacitor.isNativePlatform()
			: false;
	} catch {
		return false;
	}
}

export function useDevice(): DeviceInfo {
	const [device, setDevice] = useState<DeviceInfo>({
		isMobile: false,
		isNative: false,
		isMounted: false,
	});

	useEffect(() => {
		const isNative = detectNative();
		// MQL локальный для инстанса — не шарим между хуками.
		// window.matchMedia всегда есть в браузере; в jsdom — тоже.
		const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

		const update = () => {
			setDevice({
				// native всегда мобильный — иначе смотрим на viewport
				isMobile: isNative ? true : mql.matches,
				isNative,
				isMounted: true,
			});
		};

		update();
		// Реагируем на resize окна (десктоп → мобильный и обратно).
		// Без этого useDevice залипал бы на первом значении.
		mql.addEventListener("change", update);

		return () => {
			mql.removeEventListener("change", update);
		};
	}, []);

	return device;
}
