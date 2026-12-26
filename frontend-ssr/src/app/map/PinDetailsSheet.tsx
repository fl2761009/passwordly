"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useSwipe } from "@/hooks/useSwipe";
import { type GeoPin, timeRemaining } from "@/lib/geo-api";
import type { AuthUser } from "@/lib/ports/identity";

interface PinDetailsSheetProps {
	pin: GeoPin;
	currentUser: AuthUser | null;
	onClose: () => void;
	onReport: () => void;
	onBlock: () => void;
	onDelete: () => void;
}

function CopyableCoords({ lat, lng }: { lat: number; lng: number }) {
	const [copied, setCopied] = useState(false);

	// "lat, lng" понимают и Google Maps, и Яндекс.Карты в поисковой строке.
	// toFixed(6) ≈ 0.1м — с запасом для ~150м округления на бэкенде.
	const plain = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
	const googleUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
	const yandexUrl = `https://yandex.ru/maps/?text=${lat}%2C${lng}&z=16`;

	async function handleCopy() {
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(plain);
			} else {
				// Fallback для HTTP / старых браузеров
				const ta = document.createElement("textarea");
				ta.value = plain;
				ta.style.position = "fixed";
				ta.style.opacity = "0";
				document.body.appendChild(ta);
				ta.select();
				document.execCommand("copy");
				document.body.removeChild(ta);
			}
			setCopied(true);
			setTimeout(() => setCopied(false), 1800);
		} catch {
			// совсем не смогли — юзер может выделить текст из <code> вручную
		}
	}

	return (
		<div className="grid gap-1.5">
			<div className="flex items-center gap-1.5 min-w-0">
				<span aria-hidden="true" className="text-xs shrink-0">
					📍
				</span>
				<code
					className="font-mono tabular-nums text-xs text-neutral-700 truncate"
					title={plain}
				>
					{plain}
				</code>
				<button
					type="button"
					onClick={handleCopy}
					aria-label={
						copied ? "Координаты скопированы" : "Скопировать координаты"
					}
					className={`shrink-0 text-xs px-1.5 py-0.5 rounded transition-colors ${
						copied
							? "text-emerald-700 bg-emerald-50"
							: "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
					}`}
				>
					{copied ? "✓" : "📋"}
				</button>
				<span aria-live="polite" className="sr-only">
					{copied ? "Координаты скопированы" : ""}
				</span>
			</div>
			<div className="flex items-center gap-3 text-xs">
				<a
					href={googleUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="text-neutral-500 hover:text-neutral-900 underline-offset-2 hover:underline"
				>
					Google Maps ↗
				</a>
				<a
					href={yandexUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="text-neutral-500 hover:text-neutral-900 underline-offset-2 hover:underline"
				>
					Яндекс.Карты ↗
				</a>
			</div>
		</div>
	);
}

export function PinDetailsSheet({
	pin,
	currentUser,
	onClose,
	onReport,
	onBlock,
	onDelete,
}: PinDetailsSheetProps) {
	const isOwn = currentUser?.username === pin.username;
	const swipe = useSwipe({ onSwipeDown: onClose });

	// SSR-safe: до hyдратации document нет. На сервере selectedPin === null,
	// так что этот путь сюда не попадёт, но на всякий случай.
	if (typeof document === "undefined") return null;

	return createPortal(
		<div
			role="dialog"
			aria-modal="false"
			aria-labelledby="pin-sheet-title"
			data-testid="pin-details-sheet"
			className="fixed bottom-0 left-0 right-0 mx-auto z-modal bg-white shadow-2xl
			           max-h-[60dvh] flex flex-col
			           rounded-t-2xl pb-[env(safe-area-inset-bottom)]
			           sm:max-w-md sm:rounded-2xl sm:bottom-4"
		>
			{/* Drag handle + swipe area — только на мобильном */}
			<div {...swipe} className="shrink-0 pt-2 pb-1 sm:hidden">
				<div
					className="w-10 h-1 rounded-full bg-neutral-300 mx-auto"
					aria-hidden="true"
				/>
			</div>

			<div className="flex items-start justify-between gap-3 px-4 pt-3 pb-3 sm:pt-4">
				<div className="min-w-0">
					<h3 id="pin-sheet-title" className="text-lg font-semibold truncate">
						{pin.displayName}
					</h3>
					<p className="mt-1 text-sm text-neutral-700 break-words">
						{pin.statusText}
					</p>
					<span className="mt-2 inline-block text-xs text-neutral-500">
						⏱ Осталось: {timeRemaining(pin.expiresAt)}
					</span>
				</div>
				<button
					type="button"
					onClick={onClose}
					aria-label="Закрыть"
					className="btn-icon text-xl leading-none shrink-0"
				>
					×
				</button>
			</div>

			<div className="px-4 pb-4 overflow-auto grid gap-3">
				<CopyableCoords lat={pin.lat} lng={pin.lng} />

				{currentUser && !isOwn && (
					<div className="flex gap-2">
						<button
							type="button"
							className="btn-secondary flex-1 text-sm !bg-amber-100 !text-amber-900 hover:!bg-amber-200"
							onClick={onReport}
						>
							🚩 Пожаловаться
						</button>
						<button
							type="button"
							className="btn-secondary flex-1 text-sm !bg-red-100 !text-red-900 hover:!bg-red-200"
							onClick={onBlock}
						>
							🚫 Заблокировать
						</button>
					</div>
				)}

				{isOwn && (
					<button
						type="button"
						className="btn-danger w-full text-sm"
						onClick={onDelete}
					>
						🗑 Удалить мою метку
					</button>
				)}
			</div>
		</div>,
		document.body,
	);
}
