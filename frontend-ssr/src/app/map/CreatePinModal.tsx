"use client";

import { useState } from "react";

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

	async function handleSubmit() {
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
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content" onClick={(e) => e.stopPropagation()}>
				<button className="modal-close" onClick={onClose} aria-label="Закрыть">
					×
				</button>
				<h2>Отметиться сегодня</h2>
				{userLocation && (
					<div
						style={{
							fontSize: "0.8rem",
							color: "#888",
							marginBottom: "0.5rem",
						}}
					>
						📍 {userLocation[0].toFixed(4)}, {userLocation[1].toFixed(4)}
						{hasSelectedPoint && (
							<span style={{ marginLeft: "0.5rem" }}>(выбрано на карте)</span>
						)}
					</div>
				)}
				<div className="form-group">
					<label htmlFor="geo-status">Статус (до 140 символов)</label>
					<input
						id="geo-status"
						type="text"
						value={statusText}
						onChange={(e) => setStatusText(e.target.value)}
						placeholder="Что вы делаете сегодня?"
						maxLength={140}
						// eslint-disable-next-line jsx-a11y/no-autofocus
						autoFocus
					/>
					<div
						style={{
							fontSize: "0.75rem",
							color: "#999",
							textAlign: "right",
							marginTop: "2px",
						}}
					>
						{statusText.length}/140
					</div>
				</div>
				{error && <div className="error-message">{error}</div>}
				<button
					className="btn-primary"
					onClick={handleSubmit}
					disabled={loading || !statusText.trim()}
				>
					{loading ? "Отправка..." : "Опубликовать"}
				</button>
			</div>
		</div>
	);
}
