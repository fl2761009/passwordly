"use client";

import type { AuthUser } from "@/lib/auth";

interface MapFABProps {
	currentUser: AuthUser | null;
	hasActivePin: boolean;
	onCreate: () => void;
	onDelete: () => void;
	offsetForSheet: boolean;
}

export function MapFAB({
	currentUser,
	hasActivePin,
	onCreate,
	onDelete,
	offsetForSheet,
}: MapFABProps) {
	const bottom = offsetForSheet ? "20vh" : "1.5rem";
	const positionStyle = {
		position: "absolute" as const,
		bottom,
		right: "1.5rem",
		zIndex: 500,
	};

	if (!currentUser) {
		return (
			<div
				style={{
					...positionStyle,
					background: "rgba(255,255,255,0.95)",
					borderRadius: "12px",
					padding: "0.75rem 1rem",
					boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
					fontSize: "0.85rem",
					color: "#555",
					maxWidth: "250px",
				}}
			>
				Войдите в аккаунт, чтобы отметиться на карте
			</div>
		);
	}

	if (hasActivePin) {
		return (
			<div style={positionStyle}>
				<button
					className="btn-primary"
					style={{
						width: "auto",
						padding: "0.75rem 1.25rem",
						borderRadius: "50px",
						background: "#e74c3c",
						fontSize: "0.9rem",
						boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
					}}
					onClick={onDelete}
				>
					🗑 Удалить мою метку
				</button>
			</div>
		);
	}

	return (
		<div style={positionStyle}>
			<button
				className="btn-primary"
				style={{
					width: "auto",
					padding: "0.75rem 1.25rem",
					borderRadius: "50px",
					fontSize: "0.95rem",
					boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
				}}
				onClick={onCreate}
			>
				📍 Отметиться сегодня
			</button>
		</div>
	);
}
