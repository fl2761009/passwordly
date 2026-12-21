"use client";

import { useState } from "react";
import { AdminPanel } from "./AdminPanel";
import { useAuthContext } from "./AuthProvider";
import { LoginModal } from "./LoginModal";

export function Header() {
	const { currentUser, isAdmin, logout } = useAuthContext();
	const [showLogin, setShowLogin] = useState(false);
	const [showAdmin, setShowAdmin] = useState(false);

	return (
		<header
			style={{
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				padding: "12px 16px",
				borderBottom: "1px solid #eee",
			}}
		>
			<strong>Pocketly</strong>
			<nav style={{ display: "flex", gap: 12, alignItems: "center" }}>
				{currentUser ? (
					<>
						<span>
							{currentUser.displayName}
							{isAdmin && (
								<span style={{ fontSize: 11, color: "#888" }}>
									{" "}
									({currentUser.role})
								</span>
							)}
						</span>
						{isAdmin && (
							<button type="button" onClick={() => setShowAdmin(true)}>
								Админка
							</button>
						)}
						<button type="button" onClick={logout}>
							Выйти
						</button>
					</>
				) : (
					<button type="button" onClick={() => setShowLogin(true)}>
						Войти
					</button>
				)}
			</nav>

			{showLogin && <LoginModal onClose={() => setShowLogin(false)} />}

			{showAdmin && (
				<div
					role="dialog"
					aria-modal="true"
					onClick={() => setShowAdmin(false)}
					style={{
						position: "fixed",
						inset: 0,
						background: "rgba(0,0,0,0.4)",
						display: "grid",
						placeItems: "center",
						zIndex: 1000,
					}}
				>
					<div
						onClick={(e) => e.stopPropagation()}
						style={{
							background: "white",
							padding: 16,
							borderRadius: 12,
							minWidth: 480,
							maxWidth: "90vw",
							maxHeight: "90vh",
							overflow: "auto",
							position: "relative",
						}}
					>
						<button
							type="button"
							onClick={() => setShowAdmin(false)}
							style={{
								position: "absolute",
								top: 8,
								right: 12,
								border: "none",
								background: "transparent",
								fontSize: 20,
								cursor: "pointer",
							}}
						>
							×
						</button>
						<AdminPanel />
					</div>
				</div>
			)}
		</header>
	);
}
