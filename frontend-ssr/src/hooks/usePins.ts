"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPins as fetchPinsApi, type GeoPin } from "@/lib/geo-api";
import type { AuthUser } from "@/lib/ports/identity";

const REFRESH_INTERVAL_MS = 30_000;

export interface UsePinsResult {
	pins: GeoPin[];
	loading: boolean;
	error: string | null;
	refresh: () => Promise<void>;
	setError: (err: string | null) => void;
}

export function usePins(currentUser: AuthUser | null): UsePinsResult {
	const [pins, setPins] = useState<GeoPin[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const refresh = useCallback(async () => {
		try {
			const data = await fetchPinsApi(currentUser);
			setPins(data);
			setError(null);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Ошибка загрузки карты");
		} finally {
			setLoading(false);
		}
	}, [currentUser]);

	useEffect(() => {
		refresh();
		const interval = setInterval(refresh, REFRESH_INTERVAL_MS);
		return () => clearInterval(interval);
	}, [refresh]);

	return { pins, loading, error, refresh, setError };
}
