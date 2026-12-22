import { StaticIdentityAdapter } from "@/lib/adapters/static/identity";
import { RawUsersSource } from "@/lib/adapters/static/users-source";
import type { IdentityPort } from "@/lib/ports/identity";

let identityInstance: IdentityPort | null = null;

/**
 * Выбор адаптера. Сейчас — только static-raw.
 * Точка расширения: при NEXT_PUBLIC_DEPLOYMENT_MODE=server
 * здесь появится ServerIdentityAdapter (через прокси /api/*).
 */
export function getIdentity(): IdentityPort {
	if (identityInstance) return identityInstance;

	const mode = process.env.NEXT_PUBLIC_DEPLOYMENT_MODE || "static";
	if (mode === "server") {
		console.warn(
			"[container] server mode not implemented yet — falling back to static",
		);
	}

	identityInstance = new StaticIdentityAdapter(new RawUsersSource());
	return identityInstance;
}
