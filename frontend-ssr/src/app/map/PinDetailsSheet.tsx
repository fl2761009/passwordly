"use client";

import type { AuthUser } from "@/lib/auth";
import { type GeoPin, timeRemaining } from "@/lib/geo-api";

interface PinDetailsSheetProps {
	pin: GeoPin;
	currentUser: AuthUser | null;
	onClose: () => void;
	onReport: () => void;
	onBlock: () => void;
	onDelete: () => void;
}

export function PinDetailsSheet({
	pin,
	currentUser,
	onClose,
	onReport,
	onBlock,
	onDelete,
}: PinDetailsSheetProps) {
	const isOwn = currentUser?.username === pin.username;

	return (
		<div
			style={{
				position: "absolute",
				bottom: 0,
				left: 0,
				right: 0,
				background: "#fff",
				borderRadius: "16px 16px 0 0",
				padding: "1.5rem",
				boxShadow: "0 -4px 20px rgba(0,0,0,0.15)",
				zIndex: 600,
				maxHeight: "40vh",
				overflowY: "auto",
			}}
		>
			<div
				style={{
					display: "flex",
					justifyContent: "space-between",
					alignItems: "flex-start",
				}}
			>
				<div>
					<h3 style={{ margin: 0, fontSize: "1.1rem" }}>{pin.displayName}</h3>
					<p style={{ margin: "0.5rem 0", fontSize: "0.95rem", color: "#333" }}>
						{pin.statusText}
					</p>
					<span style={{ fontSize: "0.8rem", color: "#888" }}>
						⏱ Осталось: {timeRemaining(pin.expiresAt)}
					</span>
				</div>
				<button
					onClick={onClose}
					style={{
						background: "none",
						border: "none",
						fontSize: "1.5rem",
						cursor: "pointer",
						color: "#999",
					}}
					aria-label="Закрыть"
				>
					×
				</button>
			</div>

			{currentUser && !isOwn && (
				<div style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
					<button
						className="btn-primary"
						style={{
							flex: 1,
							background: "#f39c12",
							fontSize: "0.85rem",
							padding: "0.5rem",
						}}
						onClick={onReport}
					>
						🚩 Пожаловаться
					</button>
					<button
						className="btn-primary"
						style={{
							flex: 1,
							background: "#e74c3c",
							fontSize: "0.85rem",
							padding: "0.5rem",
						}}
						onClick={onBlock}
					>
						🚫 Заблокировать
					</button>
				</div>
			)}

			{isOwn && (
				<button
					className="btn-primary"
					style={{
						marginTop: "1rem",
						background: "#e74c3c",
						fontSize: "0.85rem",
						padding: "0.5rem",
					}}
					onClick={onDelete}
				>
					🗑 Удалить мою метку
				</button>
			)}
		</div>
	);
}
