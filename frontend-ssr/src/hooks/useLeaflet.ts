"use client";

import { useEffect, useState } from "react";

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

let leafletPromise: Promise<unknown> | null = null;

function loadLeaflet(): Promise<unknown> {
	if (typeof window === "undefined") return Promise.resolve(null);
	const w = window as unknown as { L?: unknown };
	if (w.L) return Promise.resolve(w.L);
	if (leafletPromise) return leafletPromise;

	leafletPromise = new Promise((resolve, reject) => {
		if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
			const link = document.createElement("link");
			link.rel = "stylesheet";
			link.href = LEAFLET_CSS;
			document.head.appendChild(link);
		}

		const script = document.createElement("script");
		script.src = LEAFLET_JS;
		script.async = true;
		script.onload = () => resolve((window as unknown as { L: unknown }).L);
		script.onerror = () => reject(new Error("Failed to load Leaflet"));
		document.head.appendChild(script);
	}).catch((err) => {
		// Сброс промиса при ошибке — иначе после разового сбоя сети
		// все следующие маунты получают тот же rejected-промис навсегда.
		leafletPromise = null;
		throw err;
	});

	return leafletPromise;
}

export interface UseLeafletResult {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	L: any | null;
	ready: boolean;
}

export function useLeaflet(): UseLeafletResult {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const [L, setL] = useState<any>(null);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		let cancelled = false;
		loadLeaflet()
			.then((lib) => {
				if (cancelled) return;
				setL(lib);
				setReady(true);
			})
			.catch((err) => {
				console.error("[useLeaflet]", err);
			});
		return () => {
			cancelled = true;
		};
	}, []);

	return { L, ready };
}
