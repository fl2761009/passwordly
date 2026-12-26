"use client";

import { useAuthContext } from "@/components/shared/AuthProvider";
import { HybridAuthProvider } from "@/components/shared/HybridAuthProvider";
import { MapAuthGate } from "./MapAuthGate";
import { MapContent } from "./MapContent";

export default function MapPage() {
	const { currentUser, isLoading } = useAuthContext();

	return (
		<HybridAuthProvider>
			{isLoading ? (
				<div
					role="status"
					aria-live="polite"
					className="h-full grid place-items-center text-neutral-500"
				>
					Загрузка…
				</div>
			) : !currentUser ? (
				<MapAuthGate />
			) : (
				<MapContent />
			)}
		</HybridAuthProvider>
	);
}
