"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/shared/Header";
import { MobileBottomNav } from "./MobileBottomNav";

export function MobileLayout({ children }: { children: ReactNode }) {
	return (
		<div className="min-h-dvh flex flex-col">
			<Header />
			<main
				id="main"
				className="flex-1 px-4 py-4 pb-24 max-w-screen-md mx-auto w-full"
			>
				{children}
			</main>
			<MobileBottomNav />
		</div>
	);
}
