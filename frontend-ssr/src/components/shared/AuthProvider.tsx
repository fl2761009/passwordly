"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { getIdentity } from "@/lib/container";
import type { AuthUser } from "@/lib/ports/identity";

interface AuthContextValue {
	currentUser: AuthUser | null;
	isAdmin: boolean;
	isLoading: boolean;
	login: (username: string, password: string) => Promise<void>;
	logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const identity = useMemo(() => getIdentity(), []);
	useEffect(() => {
		const cancelled = false;
		identity
			.restore()
			.then((session) => {
				console.log(
					"[AuthProvider] restore resolved:",
					JSON.stringify(session),
				);
				if (cancelled) return;
				const user = session?.user ?? null;
				// ... остальное как было
			})
			.catch((err) => {
				console.error("[AuthProvider] restore rejected:", err);
				if (!cancelled) setCurrentUser(null);
			});
		// ...
	}, [identity]);
	useEffect(() => {
		let cancelled = false;
		identity
			.restore()
			.then((session) => {
				if (cancelled) return;
				const user = session?.user ?? null;
				// Забаненый не считается залогиненным: чистим сессию.
				// Иначе на следующем restore() тот же бан вернётся снова.
				if (user?.banned) {
					identity.logout();
					setCurrentUser(null);
					return;
				}
				setCurrentUser(user);
			})
			.catch(() => {
				if (!cancelled) setCurrentUser(null);
			})
			.finally(() => {
				if (!cancelled) setIsLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [identity]);

	const login = useCallback(
		async (username: string, password: string) => {
			const session = await identity.login(username, password);
			// Страховка: identity.login() обычно сам бросает на banned,
			// но если пропустит — не пускаем в UI.
			if (session.user.banned) {
				identity.logout();
				throw new Error("Аккаунт заблокирован");
			}
			setCurrentUser(session.user);
		},
		[identity],
	);

	const logout = useCallback(() => {
		identity.logout();
		setCurrentUser(null);
	}, [identity]);

	const value: AuthContextValue = useMemo(
		() => ({
			currentUser,
			isAdmin: currentUser?.role === "admin",
			isLoading,
			login,
			logout,
		}),
		[currentUser, isLoading, login, logout],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
	return ctx;
}
