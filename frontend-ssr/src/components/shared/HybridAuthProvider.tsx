"use client";

import { createContext, type ReactNode, useContext } from "react";
import {
	type AuthHookResult,
	useAuth as useHybridAuth,
} from "@pocketly/feature-auth-hybrid";

const HybridContext = createContext<AuthHookResult | null>(null);

export function HybridAuthProvider({ children }: { children: ReactNode }) {
	const auth = useHybridAuth({
		runPow: true,
		strictBot: false,
		powZeros: 4,
	});
	return (
		<HybridContext.Provider value={auth}>{children}</HybridContext.Provider>
	);
}

export function useHybridAuthContext(): AuthHookResult {
	const ctx = useContext(HybridContext);
	if (!ctx) {
		throw new Error(
			"useHybridAuthContext must be used within <HybridAuthProvider>",
		);
	}
	return ctx;
}
