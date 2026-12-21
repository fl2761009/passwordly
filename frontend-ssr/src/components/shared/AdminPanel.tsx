"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { type AuthUser, createUser, listUsers } from "@/lib/auth";
import { useAuthContext } from "./AuthProvider";

export function AdminPanel() {
	const { isAdmin, currentUser } = useAuthContext();
	const [users, setUsers] = useState<AuthUser[] | null>(null);
	const [loadingList, setLoadingList] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	const [username, setUsername] = useState("");
	const [displayName, setDisplayName] = useState("");
	const [password, setPassword] = useState("");
	const [role, setRole] = useState<"user" | "admin">("user");

	const refreshUsers = useCallback(async () => {
		try {
			setLoadingList(true);
			const list = await listUsers();
			setUsers(list);
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setLoadingList(false);
		}
	}, []);

	useEffect(() => {
		if (isAdmin) refreshUsers();
	}, [isAdmin, refreshUsers]);

	if (!isAdmin) {
		return (
			<div style={{ padding: 16, color: "crimson" }}>
				Доступ только для администраторов.
			</div>
		);
	}

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		setError(null);
		setSuccess(null);
		setSubmitting(true);
		try {
			await createUser({
				username: username.trim(),
				displayName: displayName.trim() || undefined,
				password,
				role,
			});
			setSuccess(`Пользователь "${username}" создан`);
			setUsername("");
			setDisplayName("");
			setPassword("");
			setRole("user");
			await refreshUsers();
		} catch (err) {
			setError((err as Error).message);
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div style={{ padding: 16, maxWidth: 520 }}>
			<h2 style={{ marginTop: 0 }}>Админ-панель</h2>
			<p style={{ fontSize: 12, color: "#666" }}>
				Вы вошли как <b>{currentUser?.username}</b>
			</p>

			<form onSubmit={onSubmit} style={{ display: "grid", gap: 8 }}>
				<label>
					Логин
					<input
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						pattern="[a-zA-Z0-9_.\-]{3,32}"
						required
						autoComplete="off"
						disabled={submitting}
					/>
				</label>
				<label>
					Отображаемое имя
					<input
						value={displayName}
						onChange={(e) => setDisplayName(e.target.value)}
						autoComplete="off"
						disabled={submitting}
					/>
				</label>
				<label>
					Пароль
					<input
						type="password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						minLength={6}
						required
						autoComplete="new-password"
						disabled={submitting}
					/>
				</label>
				<label>
					Роль
					<select
						value={role}
						onChange={(e) => setRole(e.target.value as "user" | "admin")}
						disabled={submitting}
					>
						<option value="user">user</option>
						<option value="admin">admin</option>
					</select>
				</label>
				<button type="submit" disabled={submitting}>
					{submitting ? "Сохраняем…" : "Добавить пользователя"}
				</button>
			</form>

			{error && <p style={{ color: "crimson" }}>Ошибка: {error}</p>}
			{success && <p style={{ color: "green" }}>{success}</p>}

			<hr style={{ margin: "16px 0" }} />

			<button type="button" onClick={refreshUsers} disabled={loadingList}>
				{loadingList ? "Загрузка…" : "Обновить список"}
			</button>

			{users && (
				<ul style={{ marginTop: 8, paddingLeft: 18 }}>
					{users.map((u) => (
						<li key={u.username}>
							<b>{u.username}</b> — {u.displayName}{" "}
							<span style={{ color: "#888" }}>({u.role})</span>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
