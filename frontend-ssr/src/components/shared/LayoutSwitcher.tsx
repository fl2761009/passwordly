"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/shared/Header";
import { MobileLayout } from "@/components/mobile/MobileLayout";
import { WebLayout } from "@/components/web/WebLayout";
import { useDevice } from "@/hooks/useDevice";

/**
 * SSR/pre-mount оболочка: тот же контур, что у MobileLayout, но без
 * bottom-nav. Нужна, чтобы:
 *   - skip-link (#main) работал с первого кадра;
 *   - Header рендерился сразу (со skeleton'ом из isLoading) — контент не
 *     «прыгает» вниз после гидратации;
 *   - был стабильный min-h-dvh на всех состояниях.
 *
 * Классы подобраны близко к MobileLayout: для мобильных пользователей
 * переключение почти без сдвига. Для десктопа сменится px/max-width —
 * это горизонтальный сдвиг, вертикального прыжка нет.
 */
function LayoutFallback({ children }: { children: ReactNode }) {
	return (
		<div className="min-h-dvh flex flex-col">
			<Header />
			<main
				id="main"
				className="flex-1 px-4 py-4 max-w-screen-md mx-auto w-full"
			>
				{children}
			</main>
		</div>
	);
}

export function LayoutSwitcher({ children }: { children: ReactNode }) {
	const { isMounted, isMobile } = useDevice();

	// SSR + первая гидратация: одна и та же разметка на сервере и клиенте
	// (useDevice до useEffect возвращает isMounted: false) → hydration mismatch'а нет.
	if (!isMounted) {
		return <LayoutFallback>{children}</LayoutFallback>;
	}

	if (isMobile) {
		return <MobileLayout>{children}</MobileLayout>;
	}

	return <WebLayout>{children}</WebLayout>;
}
