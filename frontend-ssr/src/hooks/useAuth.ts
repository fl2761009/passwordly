"use client";

import { useMemo } from "react";
import { useAuthContext } from "@/components/shared/AuthProvider";
import type { AuthUser } from "@/lib/ports/identity";

export interface UseAuthResult {
	currentUser: AuthUser | null;
	isAuthenticated: boolean;
	isAdmin: boolean;
	isLoading: boolean;
	initialized: boolean;
	login: (username: string, password: string) => Promise<void>;
	logout: () => void;
}

/**
 * Совместимая обёртка над useAuthContext.
 * Оставлена для legacy-кода (карта и др.), который ожидает старый API
 * со статусом initialized и флагом isAuthenticated.
 *
 * Новый код должен использовать useAuthContext напрямую.
 */
export function useAuth(): UseAuthResult {
	const ctx = useAuthContext();

	// useMemo — иначе каждый рендер новый объект, и у потребителей
	// useEffect(..., [auth]) будет перезапускаться на каждый рендер.
	return useMemo<UseAuthResult>(
		() => ({
			currentUser: ctx.currentUser,
			isAuthenticated: Boolean(ctx.currentUser),
			isAdmin: ctx.isAdmin,
			isLoading: ctx.isLoading,
			initialized: !ctx.isLoading,
			login: ctx.login,
			logout: ctx.logout,
		}),
		[ctx],
	);
}
