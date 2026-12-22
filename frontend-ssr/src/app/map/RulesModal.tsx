"use client";

const RULES_TEXT = `Правила карты (18+):
1. Запрещён спам, мусорный и оскорбительный контент.
2. Ваша точка публична в течение 24 часов.
3. Вы можете пожаловаться или заблокировать другого пользователя.
4. Координаты округляются до ~150 метров для вашей приватности.
Нажимая «Отметиться», вы соглашаетесь с этими правилами.`;

export function RulesModal({ onAccept }: { onAccept: () => void }) {
	return (
		<div className="modal-overlay" onClick={onAccept}>
			<div className="modal-content" onClick={(e) => e.stopPropagation()}>
				<button className="modal-close" onClick={onAccept} aria-label="Закрыть">
					×
				</button>
				<h2>Правила карты</h2>
				<div
					style={{
						whiteSpace: "pre-line",
						fontSize: "0.9rem",
						color: "#333",
						marginBottom: "1rem",
					}}
				>
					{RULES_TEXT}
				</div>
				<button className="btn-primary" onClick={onAccept}>
					Согласен
				</button>
			</div>
		</div>
	);
}
