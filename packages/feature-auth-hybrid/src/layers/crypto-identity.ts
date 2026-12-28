import { bufToHex } from "../utils/base64";

const DB_NAME = "pocketly-hybrid-auth";
const DB_VERSION = 1;
const STORE_NAME = "keys";
const KEY_ID = "primary";
const UUID_STORAGE_KEY = "pocketly.hybrid.uuid";

interface StoredKeys {
	privateKey: CryptoKey;
	publicKey: CryptoKey;
}

export interface CryptoIdentity {
	cryptoId: string;
	sessionUuid: string;
	keyPair: CryptoKeyPair | null;
	publicKeyJwk: JsonWebKey | null;
	hasIndexedDB: boolean;
	isFirstCreation: boolean;
	source: "indexeddb" | "localstorage";
}

function openDB(): Promise<IDBDatabase | null> {
	if (typeof indexedDB === "undefined") return Promise.resolve(null);
	return new Promise((resolve) => {
		try {
			const req = indexedDB.open(DB_NAME, DB_VERSION);
			req.onupgradeneeded = () => {
				if (!req.result.objectStoreNames.contains(STORE_NAME)) {
					req.result.createObjectStore(STORE_NAME);
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
			req.onblocked = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
}

function idbGet<T>(db: IDBDatabase, key: string): Promise<T | null> {
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_NAME, "readonly");
		const req = tx.objectStore(STORE_NAME).get(key);
		req.onsuccess = () => resolve((req.result as T) ?? null);
		req.onerror = () => resolve(null);
	});
}

function idbPut(
	db: IDBDatabase,
	key: string,
	value: StoredKeys,
): Promise<boolean> {
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_NAME, "readwrite");
		const req = tx.objectStore(STORE_NAME).put(value, key);
		req.onsuccess = () => resolve(true);
		req.onerror = () => resolve(false);
	});
}

async function generateKeyPair(): Promise<CryptoKeyPair> {
	// extractable: false — приватный ключ нельзя вытащить.
	// Публичный ключ всё равно экспортируется (по спеке Web Crypto).
	return crypto.subtle.generateKey(
		{ name: "ECDSA", namedCurve: "P-256" },
		false,
		["sign", "verify"],
	);
}

async function hashPublicKey(publicKey: CryptoKey): Promise<string> {
	const spki = await crypto.subtle.exportKey("spki", publicKey);
	const digest = await crypto.subtle.digest("SHA-256", spki);
	return bufToHex(digest);
}

export async function loadOrCreateIdentity(): Promise<CryptoIdentity> {
	const db = await openDB();
	let hasIndexedDB = db !== null;
	let keyPair: CryptoKeyPair | null = null;
	let source: "indexeddb" | "localstorage" = "localstorage";
	let isFirstCreation = false;

	if (db) {
		const stored = await idbGet<StoredKeys>(db, KEY_ID);
		if (stored?.privateKey && stored?.publicKey) {
			keyPair = { privateKey: stored.privateKey, publicKey: stored.publicKey };
			source = "indexeddb";
		}
	}

	if (!keyPair) {
		isFirstCreation = true;
		try {
			keyPair = await generateKeyPair();
			if (db) {
				const ok = await idbPut(db, KEY_ID, {
					privateKey: keyPair.privateKey,
					publicKey: keyPair.publicKey,
				});
				if (!ok) hasIndexedDB = false;
				else source = "indexeddb";
			}
		} catch {
			keyPair = null;
		}
	}

	let publicKeyJwk: JsonWebKey | null = null;
	let cryptoId = "";

	if (keyPair) {
		// Локальная привязка: TS теряет narrowing после await внутри if-блока —
		// не знает, что keyPair не станет null между строками.
		// const pair решает: TS гарантирует non-null на всю оставшуюся жизнь
		// этой переменной.
		const pair = keyPair;
		try {
			publicKeyJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
			cryptoId = await hashPublicKey(pair.publicKey);
		} catch {
			// Экспорт не удался — падаем в HS256 (sessionUuid как ключ)
			keyPair = null;
			publicKeyJwk = null;
		}
	}

	// Fallback UUID в localStorage — синхронный, быстрый, выживает при недоступном IDB
	let sessionUuid = "";
	try {
		sessionUuid = localStorage.getItem(UUID_STORAGE_KEY) || "";
		if (!sessionUuid) {
			sessionUuid = crypto.randomUUID();
			localStorage.setItem(UUID_STORAGE_KEY, sessionUuid);
		}
	} catch {
		sessionUuid = crypto.randomUUID();
	}

	if (!cryptoId) {
		cryptoId = sessionUuid;
		source = "localstorage";
	}

	return {
		cryptoId,
		sessionUuid,
		keyPair,
		publicKeyJwk,
		hasIndexedDB,
		isFirstCreation,
		source,
	};
}
