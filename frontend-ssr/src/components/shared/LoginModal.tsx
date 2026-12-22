"use client";

import { type FormEvent, useState } from "react";
import { useAuthContext } from "./AuthProvider";
import { Dialog } from "./Dialog";
import { JoinRequestForm } from "./JoinRequestForm";

type Tab = "login" | "join";

export function LoginModal({ onClose }: { onClose: () => void }) {
	const [tab, setTab] = useState<Tab>("login");

	return (
		<Dialog
			open
			onClose={onClose}
			title={tab === "login" ? "Вход" : "Заявка на аккаунт"}
		>
			<div
				role="tablist"
				aria-label="Вход или заявка"
				className="flex gap-1 mb-4 p-1 bg-neutral-100 rounded-lg"
			>
				<button
					type="button"
					role="tab"
					id="tab-login"
					aria-selected={tab === "login"}
					aria-controls="panel-login"
					onClick={() => setTab("login")}
					className={`flex-1 min-h-tap rounded-md text-sm font-medium transition-colors ${
						tab === "login"
							? "bg-white text-neutral-900 shadow-sm"
							: "text-neutral-600 hover:text-neutral-900"
					}`}
				>
					Вход
				</button>
				<button
					type="button"
					role="tab"
					id="tab-join"
					aria-selected={tab === "join"}
					aria-controls="panel-join"
					onClick={() => setTab("join")}
					className={`flex-1 min-h-tap rounded-md text-sm font-medium transition-colors ${
						tab === "join"
							? "bg-white text-neutral-900 shadow-sm"
							: "text-neutral-600 hover:text-neutral-900"
					}`}
				>
					Стать постоянным
				</button>
			</div>

			{tab === "login" && (
				<div role="tabpanel" id="panel-login" aria-labelledby="tab-login">
					<LoginForm onSuccess={onClose} onCancel={onClose} />
				</div>
			)}
			{tab === "join" && (
				<div role="tabpanel" id="panel-join" aria-labelledby="tab-join">
					<JoinRequestForm />
				</div>
			)}
		</Dialog>
	);
}

function LoginForm({
	onSuccess,
	onCancel,
}: {
	onSuccess: () => void;
	onCancel: () => void;
}) {
	const { login, isLoading } = useAuthContext();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		setError(null);
		try {
			await login(username, password);
			onSuccess();
		} catch (err) {
			setError((err as Error).message);
		}
	}

	return (
		<form onSubmit={onSubmit} className="grid gap-4">
			<div>
				<label htmlFor="login-username" className="label">
					Логин
				</label>
				<input
					id="login-username"
					className="input"
					value={username}
					onChange={(e) => setUsername(e.target.value)}
					autoComplete="username"
					required
					autoFocus
				/>
			</div>
			<div>
				<label htmlFor="login-password" className="label">
					Пароль
				</label>
				<input
					id="login-password"
					type="password"
					className="input"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					autoComplete="current-password"
					required
				/>
			</div>
			{error && (
				<p role="alert" className="text-sm text-red-600">
					{error}
				</p>
			)}
			<div className="flex justify-end gap-2 pt-1">
				<button type="button" onClick={onCancel} className="btn-secondary">
					Отмена
				</button>
				<button type="submit" disabled={isLoading} className="btn-primary">
					{isLoading ? "…" : "Войти"}
				</button>
			</div>
		</form>
	);
}
