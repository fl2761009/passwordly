"use client";

import type {
	AuthHookResult,
	AuthOptions,
	AuthState,
	HybridPassport,
} from "@pocketly/contracts";
import { useCallback, useEffect, useRef, useState } from "react";
import { createProvisionalPassport, upgradePassport } from "../pipeline";

const DEFAULT_OPTIONS: Required<AuthOptions> = {
	runPow: true,
	strictBot: false,
	powZeros: 4,
	ticketTtlSeconds: 60 * 60 * 24 * 7,
};

export function useAuth(options: AuthOptions = {}): AuthHookResult {
	const opts = { ...DEFAULT_OPTIONS, ...options };
	const [state, setState] = useState<AuthState>({
		status: "idle",
		passport: null,
		error: null,
		isBotSuspected: false,
		trustScore: 0,
	});

	// Один апгрейд за раз; повторные вызовы игнорируются
	const upgradingRef = useRef(false);
	// Отмена апгрейда после unmount
	const cancelledRef = useRef(false);

	const login = useCallback(async (): Promise<HybridPassport | null> => {
		// --- Fast path: синхронно, ~5 мс ---
		let provisional: HybridPassport;
		try {
			provisional = createProvisionalPassport();
		} catch (err) {
			setState({
				status: "error",
				passport: null,
				error: err instanceof Error ? err.message : String(err),
				isBotSuspected: false,
				trustScore: 0,
			});
			return null;
		}

		// UI готов сразу — отдаём провизорный паспорт
		setState({
			status: "provisional",
			passport: provisional,
			error: null,
			isBotSuspected: false,
			trustScore: provisional.trustScore,
		});

		// --- Background upgrade: не блокирует возврат из login() ---
		if (!upgradingRef.current) {
			upgradingRef.current = true;
			void (async () => {
				try {
					const full = await upgradePassport(opts);
					if (cancelledRef.current) return;
					setState({
						status: "ready",
						passport: full,
						error: null,
						isBotSuspected: full.isBotSuspected,
						trustScore: full.trustScore,
					});
				} catch (err) {
					if (cancelledRef.current) return;
					// Оставляем провизорный паспорт, но фиксируем ошибку
					setState((prev) => ({
						...prev,
						status: prev.passport ? "provisional" : "error",
						error: err instanceof Error ? err.message : String(err),
					}));
				} finally {
					upgradingRef.current = false;
				}
			})();
		}

		// Возвращаем провизорный — но потребитель может await'ить и получить
		// финальный, если ему критично (например, перед POST на сервер).
		// См. upgradePassport() напрямую.
		return provisional;
	}, [
		opts.runPow,
		opts.strictBot,
		opts.powZeros,
		opts.ticketTtlSeconds,
	]);

	const logout = useCallback(() => {
		try {
			localStorage.removeItem("pocketly.hybrid.uuid");
		} catch {
			// ignore
		}
		setState({
			status: "idle",
			passport: null,
			error: null,
			isBotSuspected: false,
			trustScore: 0,
		});
	}, []);

	// Автозапуск при монтировании (только на клиенте — useEffect не бежит на SSG)
	useEffect(() => {
		cancelledRef.current = false;
		void login();
		return () => {
			cancelledRef.current = true;
		};
	}, [login]);

	return { ...state, login, logout };
}
