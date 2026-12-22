"use client";

import type { ReactNode } from "react";
import { MobileLayout } from "@/components/mobile/MobileLayout";
import { WebLayout } from "@/components/web/WebLayout";
import { useDevice } from "@/hooks/useDevice";

export function LayoutSwitcher({ children }: { children: ReactNode }) {
	const { isMounted, isMobile } = useDevice();

	// Во время SSR и до гидратации рендерим нейтральный контент.
	// AuthProvider уже оборачивает дерево снаружи (в layout.tsx),
	// поэтому контекст доступен дочерним компонентам и без chrome.
	if (!isMounted) {
		return <>{children}</>;
	}

	if (isMobile) {
		return <MobileLayout>{children}</MobileLayout>;
	}

	return <WebLayout>{children}</WebLayout>;
}
