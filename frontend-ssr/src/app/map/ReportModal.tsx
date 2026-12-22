"use client";

import { useState } from "react";
import type { GeoPin } from "@/lib/geo-api";

interface ReportModalProps {
	pin: GeoPin;
	onSubmit: (reason: string) => Promise<void>;
	onClose: () => void;
}

export function ReportModal({ pin, onSubmit, onClose }: ReportModalProps) {
	const [reason, setReason] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	async function handleSubmit() {
		const trimmed = reason.trim();
		if (!trimmed) {
			setError("Опишите причину");
			return;
		}
		setLoading(true);
		setError(null);
		try {
			await onSubmit(trimmed);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Ошибка");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content" onClick={(e) => e.stopPropagation()}>
				<button className="modal-close" onClick={onClose} aria-label="Закрыть">
					×
				</button>
				<h2>Пожаловаться</h2>
				<p style={{ fontSize: "0.9rem", color: "#555" }}>
					Жалоба на пользователя <strong>{pin.displayName}</strong>
				</p>
				<div className="form-group">
					<label htmlFor="report-reason">Причина</label>
					<input
						id="report-reason"
						type="text"
						value={reason}
						onChange={(e) => setReason(e.target.value)}
						placeholder="Почему вы жалуетесь?"
						// eslint-disable-next-line jsx-a11y/no-autofocus
						autoFocus
					/>
				</div>
				{error && <div className="error-message">{error}</div>}
				<button
					className="btn-primary"
					onClick={handleSubmit}
					disabled={loading || !reason.trim()}
				>
					{loading ? "Отправка..." : "Отправить жалобу"}
				</button>
			</div>
		</div>
	);
}
