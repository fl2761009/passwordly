"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/components/shared/AuthProvider";
import { Header } from "../shared/Header";

export function MobileLayout({ children }: { children: ReactNode }) {
	return (
		<AuthProvider>
			<Header />
			<div className="mobile-layout">
				<main className="mobile-main">{children}</main>
				<nav className="mobile-bottom-nav">{/* BottomNav component */}</nav>
			</div>
		</AuthProvider>
	);
}
