"use client";

import { useCallback, useEffect, useRef, useState } from "react";

async function getPosition(): Promise<[number, number]> {
	try {
		const Capacitor = (
			window as unknown as {
				Capacitor?: { isNativePlatform?: () => boolean };
			}
		).Capacitor;
		if (Capacitor?.isNativePlatform?.()) {
			const { Geolocation } = await import("@capacitor/geolocation");
			const pos = await Geolocation.getCurrentPosition();
			return [pos.coords.latitude, pos.coords.longitude];
		}
	} catch {
		// fall through to browser geolocation
	}

	if (!navigator.geolocation) {
		throw new Error("Geolocation is not supported");
	}

	return new Promise((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(
			(pos) => resolve([pos.coords.latitude, pos.coords.longitude]),
			reject,
			{ enableHighAccuracy: true, timeout: 10000 },
		);
	});
}

export interface UseGeolocationResult {
	location: [number, number] | null;
	loading: boolean;
	request: () => Promise<void>;
}

export function useGeolocation(
	fallback: [number, number],
): UseGeolocationResult {
	const [location, setLocation] = useState<[number, number] | null>(null);
	const [loading, setLoading] = useState(false);

	// Примитивы в ref — иначе инлайн-массив [a, b] меняет ссылку каждый рендер,
	// useCallback(…, [fallback]) пересоздаётся, useEffect снова запрашивает
	// геолокацию. Реальный баг при fallback передаче литералом.
	const fallbackRef = useRef<[number, number]>([fallback[0], fallback[1]]);
	fallbackRef.current = [fallback[0], fallback[1]];

	const mountedRef = useRef(true);
	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	const request = useCallback(async () => {
		setLoading(true);
		try {
			const pos = await getPosition();
			if (mountedRef.current) setLocation(pos);
		} catch {
			if (mountedRef.current) setLocation(fallbackRef.current);
		} finally {
			if (mountedRef.current) setLoading(false);
		}
	}, []);

	useEffect(() => {
		request();
	}, [request]);

	return { location, loading, request };
}
