"use client";

import { useCallback, useEffect, useState } from "react";

async function getPosition(): Promise<[number, number]> {
	// Capacitor (нативный клиент)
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
		// проваливаемся в браузерную геолокацию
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
	request: () => void;
}

export function useGeolocation(
	fallback: [number, number],
): UseGeolocationResult {
	const [location, setLocation] = useState<[number, number] | null>(null);
	const [loading, setLoading] = useState(false);

	const request = useCallback(() => {
		setLoading(true);
		getPosition()
			.then((pos) => setLocation(pos))
			.catch(() => setLocation(fallback))
			.finally(() => setLoading(false));
	}, [fallback]);

	useEffect(() => {
		request();
	}, [request]);

	return { location, loading, request };
}
