export interface HybridPassport {
	token: string;
	sub: string;
	fp: string;
	trustScore: number;
	iat: number;
	exp: number;
	isBotSuspected: boolean;
	hasIndexedDB: boolean;
	hasWebGL: boolean;
	flags: string[];
	keyPair: CryptoKeyPair | null;
	publicKeyJwk: JsonWebKey | null;
	/** nonce PoW, только при первом создании паспорта */
	powNonce?: number;
}

export interface HybridTicketPayload {
	/** Идентификатор субъекта: cryptoId (hash(spki)) или sessionUuid (fallback) */
	sub: string;
	/** SHA-256 отпечаток устройства */
	fp: string;
	/** 0..100, начисляется в пайплайне */
	trustScore: number;
	/** issued at, unix seconds */
	iat: number;
	/** expiration, unix seconds */
	exp: number;
	/** UUID из localStorage — стабилен между сессиями, используется как fallback-sub */
	sessionUuid: string;
	/** Публичный JWK для верификации без БД. Пустой {}, если IDB недоступен */
	jwk: JsonWebKey;
	/** nonce PoW, только при первом создании паспорта */
	powNonce?: number;
	/** флаги анти-бот проверки, если что-то сработало */
	botFlags?: string[];
}

export interface HybridPassport {
	token: string;
	sub: string;
	fp: string;
	trustScore: number;
	iat: number;
	exp: number;
	isBotSuspected: boolean;
	hasIndexedDB: boolean;
	hasWebGL: boolean;
	flags: string[];
	/** Ключевая пара (не экспортируемый приватный ключ) */
	keyPair: CryptoKeyPair | null;
	publicKeyJwk: JsonWebKey | null;
}

export type AuthStatus =
	| "idle"
	| "provisional"
	| "initializing"
	| "ready"
	| "error";

export interface AuthState {
	status: AuthStatus;
	passport: HybridPassport | null;
	error: string | null;
	isBotSuspected: boolean;
	trustScore: number;
}

export interface AuthOptions {
	/** Запускать PoW при первом создании паспорта (default: true) */
	runPow?: boolean;
	/** Бросать ошибку, если заподозрен бот (default: false) */
	strictBot?: boolean;
	/** Сколько ведущих нулей в PoW (default: 4) */
	powZeros?: number;
	/** TTL тикета в секундах (default: 7 дней) */
	ticketTtlSeconds?: number;
}

export interface AuthHookResult extends AuthState {
	login: () => Promise<HybridPassport | null>;
	logout: () => void;
}
