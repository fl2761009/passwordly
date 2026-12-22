export const GAS_URL = process.env.NEXT_PUBLIC_GAS_URL || "";
const JOIN_SECRET = process.env.NEXT_PUBLIC_GAS_JOIN_SECRET || "";

const NICK_RE = /^[a-z0-9_.-]{3,32}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface JoinRequestResult {
	ok: boolean;
	error?: string;
}

export async function submitJoinRequest(
	nickname: string,
	email: string,
): Promise<JoinRequestResult> {
	const nick = nickname.trim();
	const mail = email.trim();

	if (!NICK_RE.test(nick)) {
		return { ok: false, error: "Ник: 3–32 символа, латиница, цифры, _ . -" };
	}
	if (!EMAIL_RE.test(mail)) {
		return { ok: false, error: "Некорректный email" };
	}
	if (!GAS_URL || !JOIN_SECRET) {
		return { ok: false, error: "Канал заявок не настроен" };
	}

	try {
		const res = await fetch(GAS_URL, {
			method: "POST",
			// text/plain — без preflight (GAS не любит application/json)
			headers: { "Content-Type": "text/plain" },
			body: JSON.stringify({
				secret: JOIN_SECRET,
				action: "join",
				nickname: nick,
				email: mail,
			}),
		});
		if (!res.ok) {
			return { ok: false, error: `Сеть: HTTP ${res.status}` };
		}
		const data = (await res.json()) as {
			ok?: boolean;
			error?: string;
			_status?: number;
		};
		if (data.error) {
			return { ok: false, error: data.error };
		}
		return { ok: true };
	} catch (e) {
		return { ok: false, error: (e as Error).message || "Сеть недоступна" };
	}
}
