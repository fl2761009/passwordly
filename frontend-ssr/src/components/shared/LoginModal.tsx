"use client";

import { type FormEvent, useState } from "react";
import { useAuthContext } from "./AuthProvider";

export function LoginModal({ onClose }: { onClose?: () => void }) {
	const { login, isLoading } = useAuthContext();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		setError(null);
		try {
			await login(username, password);
			onClose?.();
		} catch (err) {
			setError((err as Error).message);
		}
	}

	return (
		<div
			role="dialog"
			aria-modal="true"
			style={{
				position: "fixed",
				inset: 0,
				background: "rgba(0,0,0,0.4)",
				display: "grid",
				placeItems: "center",
				zIndex: 1000,
			}}
		>
			<form
				onSubmit={onSubmit}
				style={{
					background: "white",
					padding: 24,
					borderRadius: 12,
					minWidth: 320,
					display: "grid",
					gap: 12,
				}}
			>
				<h2 style={{ margin: 0 }}>Вход</h2>
				<input
					value={username}
					onChange={(e) => setUsername(e.target.value)}
					placeholder="Логин"
					autoComplete="username"
					required
				/>
				<input
					type="password"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					placeholder="Пароль"
					autoComplete="current-password"
					required
				/>
				{error && <p style={{ color: "crimson", margin: 0 }}>{error}</p>}
				<div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
					<button type="button" onClick={onClose}>
						Отмена
					</button>
					<button type="submit" disabled={isLoading}>
						{isLoading ? "…" : "Войти"}
					</button>
				</div>
			</form>
		</div>
	);
}
