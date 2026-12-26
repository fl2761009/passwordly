"use client";

import { useState } from "react";
import { Dialog } from "@/components/shared/Dialog";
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
		<Dialog open onClose={onClose} title="Заблокировать пользователя">
			<div className="grid gap-4">
				<p className="text-sm text-neutral-600">
					Вы заблокируете <strong>{pin.displayName}</strong>. Его точки исчезнут
					из вашей карты.
				</p>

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
						type="button"
						className="btn-danger"
						onClick={handleSubmit}
						disabled={loading}
					>
						{loading ? "Обработка…" : "Заблокировать"}
					</button>
				</div>
			</div>
		</Dialog>
	);
}
