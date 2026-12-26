"use client";

const RULES_TEXT = `Правила карты (18+):
1. Запрещён спам, мусорный и оскорбительный контент.
2. Ваша точка публична в течение 24 часов.
3. Вы можете пожаловаться или заблокировать другого пользователя.
4. Координаты округляются до ~150 метров для вашей приватности.
Нажимая «Отметиться», вы соглашаетесь с этими правилами.`;

export function RulesModal({ onAccept }: { onAccept: () => void }) {
	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="rules-title"
			className="fixed inset-0 z-modal bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
		>
			<div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[85dvh] flex flex-col shadow-xl">
				<div className="p-6 overflow-auto">
					<h2 id="rules-title" className="text-xl font-semibold mb-4">
						Правила карты
					</h2>
					<div className="whitespace-pre-line text-sm text-neutral-700 mb-6">
						{RULES_TEXT}
					</div>
					<button
						type="button"
						onClick={onAccept}
						className="btn-primary w-full"
						// eslint-disable-next-line jsx-a11y/no-autofocus
						autoFocus
					>
						Согласен
					</button>
				</div>
			</div>
		</div>
	);
}
