"use client";

import { type FormEvent, useState } from "react";
import { Dialog } from "@/components/shared/Dialog";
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

	async function handleSubmit(e: FormEvent) {
		e.preventDefault();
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
		<Dialog open onClose={onClose} title="Пожаловаться">
			<form onSubmit={handleSubmit} className="grid gap-4">
				<p className="text-sm text-neutral-600">
					Жалоба на пользователя <strong>{pin.displayName}</strong>
				</p>

				<div>
					<label htmlFor="report-reason" className="label">
						Причина
					</label>
					<input
						id="report-reason"
						type="text"
						className="input"
						value={reason}
						onChange={(e) => setReason(e.target.value)}
						placeholder="Почему вы жалуетесь?"
						autoFocus
					/>
				</div>

				{error && (
					<p role="alert" className="text-sm text-red-600">
						{error}
					</p>
				)}

				<div className="flex justify-end gap-2">
					<button type="button" onClick={onClose} className="btn-secondary">
						Отмена
					</button>
					<button
						type="submit"
						className="btn-primary"
						disabled={loading || !reason.trim()}
					>
						{loading ? "Отправка…" : "Отправить жалобу"}
					</button>
				</div>
			</form>
		</Dialog>
	);
}
