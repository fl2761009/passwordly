"use client";

import { useDevice } from "@/hooks/useDevice";
import type { AuthUser } from "@/lib/ports/identity";

interface MapFABProps {
	currentUser: AuthUser | null;
	hasActivePin: boolean;
	onCreate: () => void;
	onDelete: () => void;
	offsetForSheet: boolean;
}

export function MapFAB({
	currentUser,
	hasActivePin,
	onCreate,
	onDelete,
	offsetForSheet,
}: MapFABProps) {
	const { isMobile } = useDevice();

	// Мобильный: FAB над MobileBottomNav (h-14 = 3.5rem = 56px) с зазором 1rem.
	// safe-area-inset-bottom добавляется, потому что nav сам его резервирует.
	// При открытой sheet поднимаем до 45vh (sheet max-h-[60dvh]).
	//
	// Десктоп: nav нет, sheet по центру — FAB справа не пересекается,
	// offsetForSheet не нужен, bottom-6 = 24px.
	const pos = isMobile
		? offsetForSheet
			? "bottom-[calc(45vh+env(safe-area-inset-bottom))]"
			: "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]"
		: "bottom-6";

	if (!currentUser) {
		return (
			<div
				className={`absolute ${pos} right-4 z-modal max-w-[260px] transition-all`}
			>
				<div className="bg-white/95 backdrop-blur rounded-xl px-4 py-3 shadow-lg text-sm text-neutral-600">
					Войдите в аккаунт, чтобы отметиться на карте
				</div>
			</div>
		);
	}

	if (hasActivePin) {
		return (
			<div className={`absolute ${pos} right-4 z-modal transition-all`}>
				<button
					type="button"
					onClick={onDelete}
					className="btn-danger !rounded-full px-5 shadow-lg"
				>
					🗑 Удалить мою метку
				</button>
			</div>
		);
	}

	return (
		<div className={`absolute ${pos} right-4 z-modal transition-all`}>
			<button
				type="button"
				onClick={onCreate}
				className="btn-primary !rounded-full px-5 shadow-lg"
			>
				📍 Отметиться сегодня
			</button>
		</div>
	);
}
