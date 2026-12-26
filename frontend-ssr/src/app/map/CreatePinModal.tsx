"use client";

import { type FormEvent, useState } from "react";
import { Dialog } from "@/components/shared/Dialog";

interface CreatePinModalProps {
	userLocation: [number, number] | null;
	hasSelectedPoint: boolean;
	onSubmit: (statusText: string) => Promise<void>;
	onClose: () => void;
}

export function CreatePinModal({
	userLocation,
	hasSelectedPoint,
	onSubmit,
	onClose,
}: CreatePinModalProps) {
	const [statusText, setStatusText] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e: FormEvent) {
		e.preventDefault();
		const trimmed = statusText.trim();
		if (!trimmed) {
			setError("Введите статус");
			return;
		}
		if (trimmed.length > 140) {
			setError(`Максимум 140 символов (сейчас: ${trimmed.length})`);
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
		<Dialog open onClose={onClose} title="Отметиться сегодня">
			<form onSubmit={handleSubmit} className="grid gap-4">
				{userLocation && (
					<p className="text-xs text-neutral-500">
						📍 {userLocation[0].toFixed(4)}, {userLocation[1].toFixed(4)}
						{hasSelectedPoint && (
							<span className="ml-2">(выбрано на карте)</span>
						)}
					</p>
				)}

				<div>
					<label htmlFor="geo-status" className="label">
						Статус (до 140 символов)
					</label>
					<input
						id="geo-status"
						type="text"
						className="input"
						value={statusText}
						onChange={(e) => setStatusText(e.target.value)}
						placeholder="Что вы делаете сегодня?"
						maxLength={140}
						autoFocus
					/>
					<div className="text-xs text-neutral-500 text-right mt-1">
						{statusText.length}/140
					</div>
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
						disabled={loading || !statusText.trim()}
					>
						{loading ? "Отправка…" : "Опубликовать"}
					</button>
				</div>
			</form>
		</Dialog>
	);
}
