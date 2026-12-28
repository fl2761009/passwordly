export type {
	AuthHookResult,
	AuthOptions,
	AuthState,
	HybridPassport,
} from "@pocketly/contracts";
export { useAuth } from "./hook/useAuth";
export { checkForBots } from "./layers/bot-check";
export { loadOrCreateIdentity } from "./layers/crypto-identity";
export { computeDeviceFingerprint } from "./layers/fingerprint";
export {
	decodeTicket,
	signTicketES256,
	signTicketHS256,
	verifyTicketES256,
} from "./layers/ticket";
export {
	createProvisionalPassport,
	type PipelineOptions,
	runAuthPipeline,
	upgradePassport,
} from "./pipeline";
export { type PowResult, solvePowAsync } from "./utils/pow";
