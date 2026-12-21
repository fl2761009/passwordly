"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/components/shared/AuthProvider";
import { Header } from "../shared/Header";

export function WebLayout({ children }: { children: ReactNode }) {
	return (
		<AuthProvider>
			<Header />
			<div className="web-layout">
				<main className="web-main">{children}</main>
			</div>
		</AuthProvider>
	);
}
