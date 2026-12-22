"use client";

import { type ReactNode, useCallback, useEffect, useRef } from "react";
import { useSwipe } from "@/hooks/useSwipe";

interface DialogProps {
	open: boolean;
	onClose: () => void;
	title: string;
	children: ReactNode;
}

const FOCUSABLE =
	'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Dialog({ open, onClose, title, children }: DialogProps) {
	const dialogRef = useRef<HTMLDivElement>(null);
	const previousFocusRef = useRef<HTMLElement | null>(null);

	// Возврат фокуса туда, откуда открыли
	useEffect(() => {
		if (!open) return;
		previousFocusRef.current = document.activeElement as HTMLElement | null;
		return () => previousFocusRef.current?.focus();
	}, [open]);

	// Автофокус на первый интерактивный элемент
	useEffect(() => {
		if (!open) return;
		const el = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE);
		el?.focus();
	}, [open]);

	// Scroll-lock на body
	useEffect(() => {
		if (!open) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, [open]);

	// Escape + focus-trap
	const onKeyDown = useCallback(
		(e: React.KeyboardEvent<HTMLDivElement>) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				onClose();
				return;
			}
			if (e.key !== "Tab") return;

			const focusables =
				dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
			if (!focusables || focusables.length === 0) return;

			const first = focusables[0];
			const last = focusables[focusables.length - 1];

			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		},
		[onClose],
	);

	// Свайп вниз по шапке закрывает sheet на мобильном
	const swipe = useSwipe({ onSwipeDown: onClose });

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-modal bg-black/40 flex items-end sm:items-center justify-center"
			onClick={onClose}
			role="presentation"
		>
			<div
				ref={dialogRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby="dialog-title"
				onClick={(e) => e.stopPropagation()}
				onKeyDown={onKeyDown}
				className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl
				           max-h-[90dvh] sm:max-h-[85vh] flex flex-col
				           shadow-xl"
			>
				{/* drag-handle + шапка (свайп вниз) */}
				<div {...swipe} className="shrink-0">
					<div
						className="flex justify-center pt-2 pb-1 sm:hidden"
						aria-hidden="true"
					>
						<div className="w-10 h-1 rounded-full bg-neutral-300" />
					</div>
					<header className="flex items-center justify-between px-4 py-2 sm:py-3 border-b border-neutral-200">
						<h2 id="dialog-title" className="text-lg font-semibold truncate">
							{title}
						</h2>
						<button
							type="button"
							onClick={onClose}
							aria-label="Закрыть"
							className="btn-icon text-xl leading-none"
						>
							×
						</button>
					</header>
				</div>
				<div className="p-4 overflow-auto">{children}</div>
			</div>
		</div>
	);
}
