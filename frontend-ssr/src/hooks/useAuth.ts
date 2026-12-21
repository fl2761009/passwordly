"use client";

import { useCallback, useEffect, useState } from "react";
import {
	type AuthUser,
	login as apiLogin,
	clearSession,
	fetchProfile,
	getStoredUser,
	getToken,
} from "@/lib/auth";

export interface UseAuthResult {
	currentUser: AuthUser | null;
	isAuthenticated: boolean;
	isAdmin: boolean;
	isLoading: boolean;
	initialized: boolean;
	login: (username: string, password: string) => Promise<void>;
	logout: () => void;
}

export function useAuth(): UseAuthResult {
	const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [initialized, setInitialized] = useState(false);

	// При монтировании: если есть токен — проверить профиль
	useEffect(() => {
		let cancelled = false;

		async function init() {
			const token = getToken();
			if (!token) {
				if (!cancelled) setInitialized(true);
				return;
			}

			// Оптимистично показываем сохранённого юзера
			const stored = getStoredUser();
			if (stored && !cancelled) setCurrentUser(stored);

			try {
				const fresh = await fetchProfile();
				if (!cancelled) setCurrentUser(fresh);
			} catch {
				if (!cancelled) {
					clearSession();
					setCurrentUser(null);
				}
			} finally {
				if (!cancelled) setInitialized(true);
			}
		}

		init();
		return () => {
			cancelled = true;
		};
	}, []);

	const login = useCallback(async (username: string, password: string) => {
		setIsLoading(true);
		try {
			const { user } = await apiLogin(username, password);
			setCurrentUser(user);
		} finally {
			setIsLoading(false);
		}
	}, []);

	const logout = useCallback(() => {
		clearSession();
		setCurrentUser(null);
	}, []);

	return {
		currentUser,
		isAuthenticated: Boolean(currentUser),
		isAdmin: currentUser?.role === "admin",
		isLoading,
		initialized,
		login,
		logout,
	};
}
