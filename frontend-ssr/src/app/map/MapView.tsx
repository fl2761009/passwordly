"use client";

import { useEffect, useRef } from "react";
import { useLeaflet } from "@/hooks/useLeaflet";
import { DEFAULT_CENTER, type GeoPin } from "@/lib/geo-api";

interface MapViewProps {
	pins: GeoPin[];
	onPinSelect: (pin: GeoPin) => void;
	onMapClick: (lat: number, lng: number) => void;
	center?: [number, number];
}

export function MapView({
	pins,
	onPinSelect,
	onMapClick,
	center = DEFAULT_CENTER,
}: MapViewProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const mapRef = useRef<any>(null);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const markersRef = useRef<any>(null);

	const { L, ready } = useLeaflet();

	const callbacksRef = useRef({ onPinSelect, onMapClick });
	callbacksRef.current = { onPinSelect, onMapClick };

	// Создаём карту один раз. center берём из initial-значения —
	// последующие изменения центра обрабатывает эффект ниже через setView,
	// без пересоздания карты (иначе сбрасываются зум, пан и открытые попапы).
	const initialCenterRef = useRef(center);

	useEffect(() => {
		if (!ready || !L || !containerRef.current || mapRef.current) return;

		const map = L.map(containerRef.current).setView(
			initialCenterRef.current,
			13,
		);
		L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
			attribution: "&copy; OpenStreetMap contributors",
			maxZoom: 19,
		}).addTo(map);

		map.on("click", (e: { latlng: { lat: number; lng: number } }) => {
			callbacksRef.current.onMapClick(e.latlng.lat, e.latlng.lng);
		});

		markersRef.current = L.layerGroup().addTo(map);
		mapRef.current = map;

		return () => {
			map.remove();
			mapRef.current = null;
			markersRef.current = null;
		};
	}, [ready, L]);

	// Рецентровка по смене center — без пересоздания карты
	const centerLat = center[0];
	const centerLng = center[1];
	useEffect(() => {
		if (!mapRef.current) return;
		mapRef.current.setView([centerLat, centerLng], mapRef.current.getZoom());
	}, [centerLat, centerLng]);

	useEffect(() => {
		if (!L || !markersRef.current) return;
		const group = markersRef.current;
		group.clearLayers();

		for (const pin of pins) {
			const marker = L.marker([pin.lat, pin.lng]);
			marker.bindPopup(`${pin.displayName}: ${pin.statusText}`);
			marker.on("click", () => callbacksRef.current.onPinSelect(pin));
			group.addLayer(marker);
		}
	}, [pins, L]);

	return <div ref={containerRef} className="w-full h-full" />;
}
