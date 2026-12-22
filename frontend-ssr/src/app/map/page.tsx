"use client";

import { useCallback, useState } from "react";
import { useAuthContext } from "@/components/shared/AuthProvider";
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
} from "@/lib/geo-api";
import { BlockModal } from "./BlockModal";
import { CreatePinModal } from "./CreatePinModal";
import { MapFAB } from "./MapFAB";
import { MapView } from "./MapView";
import { PinDetailsSheet } from "./PinDetailsSheet";
import { ReportModal } from "./ReportModal";
import { RulesModal } from "./RulesModal";

export default function MapPage() {
	const { currentUser } = useAuthContext();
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
		if (!currentUser || !selectedPin) return;
		await blockUser(currentUser, selectedPin.username);
		setBlockOpen(false);
		setSelectedPin(null);
		await refresh();
	}, [currentUser, selectedPin, refresh]);

	const myActivePin = pins.find((p) => p.username === currentUser?.username);

	return (
		<div style={{ position: "relative", height: "100vh", width: "100vw" }}>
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

			<MapView
				pins={pins}
				onPinSelect={setSelectedPin}
				onMapClick={handleMapClick}
				center={DEFAULT_CENTER}
			/>

			{loading && (
				<div
					className="loading-state"
					style={{
						position: "absolute",
						top: 0,
						left: 0,
						right: 0,
						zIndex: 500,
						padding: "1rem",
					}}
				>
					<p>Загрузка карты...</p>
				</div>
			)}

			{error && (
				<div
					className="error-message"
					style={{
						position: "absolute",
						top: "1rem",
						left: "1rem",
						right: "1rem",
						zIndex: 500,
					}}
				>
					{error}
				</div>
			)}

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
		</div>
	);
}
