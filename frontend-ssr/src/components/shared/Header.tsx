"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminPanel } from "./AdminPanel";
import { useAuthContext } from "./AuthProvider";
import { Dialog } from "./Dialog";
import { LoginModal } from "./LoginModal";

export function Header() {
	const { currentUser, isAdmin, isLoading, logout } = useAuthContext();
	const [showLogin, setShowLogin] = useState(false);
	const [showAdmin, setShowAdmin] = useState(false);

	return (
		<>
			<header className="app-header">
				<div className="flex items-center justify-between gap-2 h-14 px-4">
					<div className="flex items-center gap-4">
						<Link
							href="/"
							className="text-lg font-bold tracking-tight text-neutral-900"
						>
							Pocketly
						</Link>

						<Link
							href="/map"
							aria-label="Перейти на карту"
							className="text-sm font-semibold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md px-1 py-0.5 transition-opacity"
						>
							Карта
						</Link>
					</div>

					<nav className="flex items-center gap-1" aria-label="Аккаунт">
						{currentUser ? (
							<>
								<span className="hidden sm:inline text-sm text-neutral-600 mr-2 truncate max-w-[12rem]">
									{currentUser.displayName}
								</span>
								{isAdmin && (
									<button
										type="button"
										onClick={() => setShowAdmin(true)}
										className="btn-ghost px-3 text-sm"
									>
										Админка
									</button>
								)}
								<button
									type="button"
									onClick={logout}
									className="btn-ghost px-3 text-sm"
								>
									Выйти
								</button>
							</>
						) : isLoading ? (
							<span
								aria-busy="true"
								aria-label="Проверка сессии"
								className="inline-block w-16 h-8 rounded-md bg-neutral-100 animate-pulse"
							/>
						) : (
							<button
								type="button"
								onClick={() => setShowLogin(true)}
								className="btn-primary px-4"
							>
								Войти
							</button>
						)}
					</nav>
				</div>
			</header>

			{showLogin && <LoginModal onClose={() => setShowLogin(false)} />}

			<Dialog
				open={showAdmin}
				onClose={() => setShowAdmin(false)}
				title="Админ-панель"
			>
				<AdminPanel />
			</Dialog>
		</>
	);
}
