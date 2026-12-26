"use client";

import { useHybridAuthContext } from "@/components/shared/HybridAuthProvider";

// data-* attributes are a test contract — see e2e-tests/tests/e2e/map-hybrid.spec.js
export function TrustBadge() {
	const { status, trustScore, isBotSuspected, passport, error } =
		useHybridAuthContext();

	if (status === "idle") return null;

	const color =
		trustScore >= 80
			? "bg-emerald-50 text-emerald-700 border-emerald-200"
			: trustScore >= 50
				? "bg-amber-50 text-amber-700 border-amber-200"
				: "bg-red-50 text-red-700 border-red-200";

	const dot =
		status === "ready"
			? isBotSuspected
				? "bg-red-500"
				: "bg-emerald-500"
			: error
				? "bg-red-500"
				: "bg-neutral-400 animate-pulse";

	return (
		<span
			data-testid="trust-badge"
			data-status={status}
			data-trust-score={trustScore}
			data-bot-suspected={String(isBotSuspected)}
			data-flags={passport?.flags?.join(",") ?? ""}
			data-fingerprint={passport?.fp ?? ""}
			data-sub={passport?.sub ?? ""}
			data-error={error ?? ""}
			data-pow-ran={String(Boolean(passport?.powNonce ?? false))}
			className={`inline-flex items-center gap-1.5 text-xs font-medium border rounded-full px-2 py-0.5 shadow-sm ${color}`}
			title={
				error
					? `Ошибка: ${error}`
					: passport?.flags?.length
						? `Флаги: ${passport.flags.join(", ")}`
						: "Уровень доверия устройства"
			}
		>
			<span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
			trust {trustScore}
			{status === "provisional" && !error && (
				<span className="text-neutral-500">· апгрейд…</span>
			)}
			{status === "provisional" && error && (
				<span className="text-red-600">· ошибка</span>
			)}
		</span>
	);
}
