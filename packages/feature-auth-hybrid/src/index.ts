export { useAuth } from "./hook/useAuth";
export { runAuthPipeline, type PipelineOptions } from "./pipeline";
export { checkForBots } from "./layers/bot-check";
export { computeDeviceFingerprint } from "./layers/fingerprint";
export { loadOrCreateIdentity } from "./layers/crypto-identity";
export {
	signTicketES256,
	signTicketHS256,
	decodeTicket,
	verifyTicketES256,
} from "./layers/ticket";
export { solvePow } from "./utils/pow";
