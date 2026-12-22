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
		if (!localStorage.getItem(RULES_KEY)) {
			setShowRules(true);
		}
	}, []);

	const accept = useCallback(() => {
		if (typeof window !== "undefined") {
			localStorage.setItem(RULES_KEY, "true");
		}
		setShowRules(false);
	}, []);

	return { showRules, accept };
}
