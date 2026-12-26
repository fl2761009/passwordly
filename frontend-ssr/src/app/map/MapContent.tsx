"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthContext } from "@/components/shared/AuthProvider";
import { useHybridAuthContext } from "@/components/shared/HybridAuthProvider";
import { useGeolocation } from "@/hooks/useGeolocation";
import { usePins } from "@/hooks/usePins";
import { useRulesAcceptance } from "@/hooks/useRulesAcceptance";
import {
	blockUser,
	createPin,
	DEFAULT_CENTER,
	deleteMyPin,
	type GeoPin,
	reportPin,
	setHybridToken,
} from "@/lib/geo-api";
import { BlockModal } from "./BlockModal";
import { CreatePinModal } from "./CreatePinModal";
import { MapFAB } from "./MapFAB";
import { MapView } from "./MapView";
import { PinDetailsSheet } from "./PinDetailsSheet";
import { ReportModal } from "./ReportModal";
import { RulesModal } from "./RulesModal";
import { TrustBadge } from "./TrustBadge";

export function MapContent() {
	const { currentUser } = useAuthContext();
	const { passport } = useHybridAuthContext();
	const { pins, loading, error, refresh, setError } = usePins(currentUser);
	const { location: userLocation, request: requestGeolocation } =
		useGeolocation(DEFAULT_CENTER);
	const { showRules, accept: acceptRules } = useRulesAcceptance();

	const [selectedPin, setSelectedPin] = useState<GeoPin | null>(null);
	const [createOpen, setCreateOpen] = useState(false);
	const [selectedPoint, setSelectedPoint] = useState<[number, number] | null>(
		null,
	);
	const [reportOpen, setReportOpen] = useState(false);
	const [blockOpen, setBlockOpen] = useState(false);

	// Прокидываем гибридный токен в geo-api. Как только паспорт готов
	// (provisional → ready), токен обновляется. На unmount — чистим.
	useEffect(() => {
		setHybridToken(passport?.token ?? null);
		return () => setHybridToken(null);
	}, [passport?.token]);

	const closeCreateModal = useCallback(() => {
		setCreateOpen(false);
		setSelectedPoint(null);
	}, []);

	const handleMapClick = useCallback(
		(lat: number, lng: number) => {
			if (!currentUser) {
				setError("Войдите, чтобы отметить точку");
				return;
			}
			setSelectedPoint([lat, lng]);
			setCreateOpen(true);
		},
		[currentUser, setError],
	);

	const handleCreatePin = useCallback(
		async (statusText: string) => {
			if (!currentUser) throw new Error("Нужна авторизация");
			const [lat, lng] = selectedPoint ?? userLocation ?? DEFAULT_CENTER;
			await createPin(currentUser, { lat, lng, statusText });
			closeCreateModal();
			await refresh();
		},
		[currentUser, selectedPoint, userLocation, refresh, closeCreateModal],
	);

	const handleDelete = useCallback(async () => {
		if (!currentUser) return;
		try {
			await deleteMyPin(currentUser);
			setSelectedPin(null);
			await refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Ошибка");
		}
	}, [currentUser, refresh, setError]);

	const handleReport = useCallback(
		async (reason: string) => {
			if (!currentUser || !selectedPin) throw new Error("Нет данных");
			await reportPin(currentUser, selectedPin.id, reason);
			setReportOpen(false);
			await refresh();
		},
		[currentUser, selectedPin, refresh],
	);

	const handleBlock = useCallback(async () => {
		if (!currentUser || !selectedPin) throw new Error("Нет данных");
		await blockUser(currentUser, selectedPin.username);
		setBlockOpen(false);
		setSelectedPin(null);
		await refresh();
	}, [currentUser, selectedPin, refresh]);

	const myActivePin = pins.find((p) => p.username === currentUser?.username);

	return (
		<div data-map-page className="absolute inset-0 isolate">
			<MapView
				pins={pins}
				onPinSelect={setSelectedPin}
				onMapClick={handleMapClick}
				center={DEFAULT_CENTER}
			/>

			{/* Бейдж доверия — top-16, чтобы не пересекаться с loading/error на top-4 */}
			<div className="fixed top-16 right-4 z-40">
				<TrustBadge />
			</div>

			{loading && (
				<div
					role="status"
					aria-live="polite"
					className="absolute top-4 inset-x-4 z-modal"
				>
					<div className="bg-white/95 backdrop-blur rounded-lg shadow-lg px-4 py-2 text-sm text-center">
						Загрузка карты…
					</div>
				</div>
			)}

			{error && (
				<div role="alert" className="absolute top-4 inset-x-4 z-modal">
					<div className="bg-red-50 border border-red-200 rounded-lg shadow-lg px-4 py-2 text-sm text-red-700">
						{error}
					</div>
				</div>
			)}

			<MapFAB
				currentUser={currentUser}
				hasActivePin={Boolean(myActivePin)}
				onCreate={() => {
					requestGeolocation();
					setSelectedPoint(null);
					setCreateOpen(true);
				}}
				onDelete={handleDelete}
				offsetForSheet={selectedPin !== null}
			/>

			{selectedPin && (
				<PinDetailsSheet
					pin={selectedPin}
					currentUser={currentUser}
					onClose={() => setSelectedPin(null)}
					onReport={() => setReportOpen(true)}
					onBlock={() => setBlockOpen(true)}
					onDelete={handleDelete}
				/>
			)}

			{showRules && <RulesModal onAccept={acceptRules} />}

			{createOpen && (
				<CreatePinModal
					userLocation={userLocation}
					hasSelectedPoint={selectedPoint !== null}
					onSubmit={handleCreatePin}
					onClose={closeCreateModal}
				/>
			)}

			{reportOpen && selectedPin && (
				<ReportModal
					pin={selectedPin}
					onSubmit={handleReport}
					onClose={() => setReportOpen(false)}
				/>
			)}

			{blockOpen && selectedPin && (
				<BlockModal
					pin={selectedPin}
					onSubmit={handleBlock}
					onClose={() => setBlockOpen(false)}
				/>
			)}
		</div>
	);
}
