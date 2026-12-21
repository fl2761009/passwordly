"use client";

import { createContext, type ReactNode, useContext } from "react";
import { type UseAuthResult, useAuth } from "@/hooks/useAuth";

const AuthContext = createContext<UseAuthResult | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const auth = useAuth();
	return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): UseAuthResult {
	const ctx = useContext(AuthContext);
	if (!ctx) {
		throw new Error("useAuthContext must be used within <AuthProvider>");
	}
	return ctx;
}
