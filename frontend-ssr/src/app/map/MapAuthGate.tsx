"use client";

import { useState } from "react";
import { LoginModal } from "@/components/shared/LoginModal";
import { DEFAULT_CENTER } from "@/lib/geo-api";
import { MapView } from "./MapView";

export function MapAuthGate() {
	const [showLogin, setShowLogin] = useState(false);

	return (
		<div
			data-map-page
			data-testid="map-auth-gate"
			className="relative h-full isolate"
		>
			<MapView
				pins={[]}
				onPinSelect={() => {}}
				onMapClick={() => {}}
				center={DEFAULT_CENTER}
			/>

			<div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-10">
				<div className="bg-white rounded-2xl p-6 max-w-sm text-center shadow-xl">
					<div className="text-4xl mb-8" aria-hidden="true">
						🗺️
					</div>
					<h2 className="text-xl font-semibold mb-2">Войдите в аккаунт</h2>
					<p className="text-sm text-neutral-600 mb-4">
						Точки других пользователей видны только авторизованным.
					</p>
					<button
						type="button"
						onClick={() => setShowLogin(true)}
						className="btn-primary w-full"
					>
						Войти
					</button>
				</div>
			</div>

			{showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
		</div>
	);
}
