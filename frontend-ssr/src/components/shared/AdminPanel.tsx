"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getIdentity } from "@/lib/container";
import type { AuthUser } from "@/lib/ports/identity";
import { useAuthContext } from "./AuthProvider";

const GH_REPO = process.env.NEXT_PUBLIC_GH_REPO || "fl2761009/passwordy";
const GH_BRANCH = process.env.NEXT_PUBLIC_GH_BRANCH || "main";
const GH_USERS_PATH = process.env.NEXT_PUBLIC_GH_USERS_PATH || "tmp/users.json";
const GH_EDIT_URL = `https://github.com/${GH_REPO}/edit/${GH_BRANCH}/${GH_USERS_PATH}`;

export function AdminPanel() {
	const { isAdmin, currentUser } = useAuthContext();
	const identity = useMemo(() => getIdentity(), []);
	const canWrite = useMemo(
		() => typeof identity.createUser === "function",
		[identity],
	);

	const [users, setUsers] = useState<AuthUser[] | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const refreshUsers = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);
			const list = await identity.listUsers();
			setUsers(list);
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setLoading(false);
		}
	}, [identity]);

	useEffect(() => {
		if (isAdmin) refreshUsers();
	}, [isAdmin, refreshUsers]);

	if (!isAdmin) {
		return (
			<p role="alert" className="text-red-600">
				Доступ только для администраторов.
			</p>
		);
	}

	return (
		<div className="grid gap-5">
			<p className="text-xs text-neutral-500">
				Вы вошли как <b>{currentUser?.username}</b>
			</p>

			{!canWrite && (
				<div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm">
					<p className="font-medium text-amber-900 mb-1">Read-only режим</p>
					<p className="text-amber-800">
						Приложение работает без сервера в данный момент. Чтобы добавить или
						изменить пользователя:
					</p>
					<ol className="list-decimal list-inside mt-1 text-amber-800">
						<li>
							Сгенерируйте запись:{" "}
							<code className="bg-amber-100 px-1 rounded">
								node scripts/generate-user.js &lt;ник&gt; [user|admin]
							</code>{" "}
							— пароль уйдёт на email из заявки через GAS.
						</li>
						<li>
							Скопируйте JSON в{" "}
							<code className="bg-amber-100 px-1 rounded">{GH_USERS_PATH}</code>
							.
						</li>
					</ol>
					<a
						href={GH_EDIT_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-block mt-2 text-amber-900 underline font-medium"
					>
						Редактировать на GitHub ↗
					</a>
				</div>
			)}

			<hr className="border-neutral-200" />

			<div className="flex items-center justify-between">
				<h3 className="text-sm font-semibold text-neutral-700">Пользователи</h3>
				<button
					type="button"
					onClick={refreshUsers}
					disabled={loading}
					className="btn-ghost px-3 text-sm"
				>
					{loading ? "Загрузка…" : "Обновить"}
				</button>
			</div>

			{error && (
				<p role="alert" className="text-sm text-red-600">
					{error}
				</p>
			)}

			{loading && users === null && !error && (
				<p className="text-sm text-neutral-500">Загружаем список…</p>
			)}

			{users && users.length === 0 && (
				<p className="text-sm text-neutral-500">Пока никого нет.</p>
			)}

			{users && users.length > 0 && (
				<ul className="rounded-xl border border-neutral-200 divide-y divide-neutral-200 overflow-hidden">
					{users.map((u) => (
						<li
							key={u.username}
							className="flex items-center justify-between gap-3 px-3 py-2.5"
						>
							<div className="min-w-0">
								<p className="font-medium truncate">
									{u.username}
									{u.banned && (
										<span className="ml-2 text-xs text-red-600">забанен</span>
									)}
								</p>
								<p className="text-xs text-neutral-500 truncate">
									{u.displayName}
								</p>
							</div>
							<span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
								{u.role}
							</span>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
