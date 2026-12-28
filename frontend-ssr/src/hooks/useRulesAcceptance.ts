"use client";

import { useCallback, useEffect, useState } from "react";

const RULES_KEY = "geo-map-rules-accepted";

export interface UseRulesAcceptanceResult {
	showRules: boolean;
	accept: () => void;
}

export function useRulesAcceptance(): UseRulesAcceptanceResult {
	const [showRules, setShowRules] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return;

		const sync = () => {
			setShowRules(!localStorage.getItem(RULES_KEY));
		};

		sync();

		// Синхронизация между вкладками: storage-event прилетает
		// во все вкладки, кроме той, что сделала запись.
		const onStorage = (e: StorageEvent) => {
			if (e.key === RULES_KEY) sync();
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const accept = useCallback(() => {
		if (typeof window !== "undefined") {
			localStorage.setItem(RULES_KEY, "true");
		}
		setShowRules(false);
	}, []);

	return { showRules, accept };
}
