"use client";

import { useState } from "react";
import type { GeoPin } from "@/lib/geo-api";

interface BlockModalProps {
	pin: GeoPin;
	onSubmit: () => Promise<void>;
	onClose: () => void;
}

export function BlockModal({ pin, onSubmit, onClose }: BlockModalProps) {
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	async function handleSubmit() {
		setLoading(true);
		setError(null);
		try {
			await onSubmit();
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
				<h2>Заблокировать пользователя</h2>
				<p style={{ fontSize: "0.9rem", color: "#555" }}>
					Вы заблокируете <strong>{pin.displayName}</strong>. Его точки исчезнут
					из вашей карты.
				</p>
				{error && <div className="error-message">{error}</div>}
				<button
					className="btn-primary"
					style={{ background: "#e74c3c" }}
					onClick={handleSubmit}
					disabled={loading}
				>
					{loading ? "Обработка..." : "Заблокировать"}
				</button>
			</div>
		</div>
	);
}
