"use client";

import type { TouchEvent } from "react";
import { useCallback, useRef } from "react";

export interface SwipeHandlers {
	onSwipeLeft?: () => void;
	onSwipeRight?: () => void;
	onSwipeUp?: () => void;
	onSwipeDown?: () => void;
}

const THRESHOLD = 50;
const RESTRAINT = 50;
const MAX_DURATION = 500;

export function useSwipe(handlers: SwipeHandlers) {
	const startRef = useRef<{ x: number; y: number; t: number } | null>(null);
	// Handlers в ref: стабильные колбэки ниже (useCallback с []),
	// поэтому без ref они бы застыли на первом рендере.
	const handlersRef = useRef(handlers);
	handlersRef.current = handlers;

	const onTouchStart = useCallback((e: TouchEvent<HTMLElement>) => {
		const t = e.touches[0];
		startRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
	}, []);

	const onTouchEnd = useCallback((e: TouchEvent<HTMLElement>) => {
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
			(dx < 0
				? handlersRef.current.onSwipeLeft
				: handlersRef.current.onSwipeRight)?.();
		} else if (absDy > absDx && absDy > THRESHOLD && absDx < RESTRAINT) {
			(dy < 0
				? handlersRef.current.onSwipeUp
				: handlersRef.current.onSwipeDown)?.();
		}
	}, []);

	// Если браузер отменил touch (например, скролл перехватил),
	// сбрасываем startRef — иначе следующий touchEnd увидит «зависший» старт.
	const onTouchCancel = useCallback(() => {
		startRef.current = null;
	}, []);

	return { onTouchStart, onTouchEnd, onTouchCancel };
}
