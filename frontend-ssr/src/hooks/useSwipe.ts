"use client";

import type { TouchEvent } from "react";
import { useRef } from "react";

export interface SwipeHandlers {
	onSwipeLeft?: () => void;
	onSwipeRight?: () => void;
	onSwipeUp?: () => void;
	onSwipeDown?: () => void;
}

const THRESHOLD = 50; // px — минимальная дистанция свайпа
const RESTRAINT = 50; // px — максимальное отклонение по перпендикуляру
const MAX_DURATION = 500; // ms — медленный свайп игнорируем

export function useSwipe(handlers: SwipeHandlers) {
	const startRef = useRef<{ x: number; y: number; t: number } | null>(null);

	return {
		onTouchStart: (e: TouchEvent<HTMLElement>) => {
			const t = e.touches[0];
			startRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
		},
		onTouchEnd: (e: TouchEvent<HTMLElement>) => {
			const start = startRef.current;
			startRef.current = null;
			if (!start) return;

			const t = e.changedTouches[0];
			const dx = t.clientX - start.x;
			const dy = t.clientY - start.y;
			const dt = Date.now() - start.t;
			if (dt > MAX_DURATION) return;

			const absDx = Math.abs(dx);
			const absDy = Math.abs(dy);

			if (absDx > absDy && absDx > THRESHOLD && absDy < RESTRAINT) {
				(dx < 0 ? handlers.onSwipeLeft : handlers.onSwipeRight)?.();
			} else if (absDy > absDx && absDy > THRESHOLD && absDx < RESTRAINT) {
				(dy < 0 ? handlers.onSwipeUp : handlers.onSwipeDown)?.();
			}
		},
	};
}
