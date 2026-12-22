"use client";

import { type FormEvent, useState } from "react";
import { submitJoinRequest } from "@/lib/join-request";

export function JoinRequestForm() {
	const [nickname, setNickname] = useState("");
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [done, setDone] = useState(false);

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		setError(null);
		setSubmitting(true);
		try {
			const result = await submitJoinRequest(nickname, email);
			if (!result.ok) {
				setError(result.error || "Ошибка");
				return;
			}
			setDone(true);
		} finally {
			setSubmitting(false);
		}
	}

	if (done) {
		return (
			<div className="grid gap-3">
				<p className="text-sm">
					Заявка на ник <b>{nickname}</b> отправлена.
				</p>
				<p className="text-sm text-neutral-600">
					Админ рассмотрит её. Когда аккаунт будет создан, на{" "}
					<b>{email}</b> придёт письмо с логином и временным паролем.
				</p>
				<button
					type="button"
					className="btn-secondary text-sm self-start"
					onClick={() => {
						setDone(false);
						setNickname("");
						setEmail("");
					}}
				>
					Отправить ещё одну
				</button>
			</div>
		);
	}

	return (
		<form onSubmit={onSubmit} className="grid gap-4">
			<p className="text-sm text-neutral-600">
				Постоянный аккаунт нужен, чтобы сохранить ник и прогресс. Заявку
				рассматривает админ, пароль придёт на email.
			</p>

			<div>
				<label htmlFor="join-nickname" className="label">
					Никнейм
				</label>
				<input
					id="join-nickname"
					className="input"
					value={nickname}
					onChange={(e) => setNickname(e.target.value)}
					pattern="[a-zA-Z0-9_.\-]{3,32}"
					required
					autoComplete="off"
					autoFocus
					disabled={submitting}
				/>
			</div>

			<div>
				<label htmlFor="join-email" className="label">
					Email
				</label>
				<input
					id="join-email"
					type="email"
					className="input"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					required
					autoComplete="email"
					disabled={submitting}
				/>
				<p className="text-xs text-neutral-500 mt-1">
					На него придёт пароль, когда админ примет заявку.
				</p>
			</div>

			{error && (
				<p role="alert" className="text-sm text-red-600">
					{error}
				</p>
			)}

			<button type="submit" className="btn-primary" disabled={submitting}>
				{submitting ? "Отправляем…" : "Отправить заявку"}
			</button>
		</form>
	);
}
