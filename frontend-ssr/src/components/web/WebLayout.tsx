"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/shared/Header";

export function WebLayout({ children }: { children: ReactNode }) {
	return (
		<div className="min-h-dvh flex flex-col">
			<Header />
			<main
				id="main"
				className="flex-1 px-6 py-6 max-w-screen-xl mx-auto w-full"
			>
				{children}
			</main>
		</div>
	);
}
