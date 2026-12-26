import { expect } from "@playwright/test";
import { BasePage } from "./BasePage.js";

/**
 * Page Object for /map.
 * Encapsulates TrustBadge state, hybrid-auth side effects
 * (localStorage/IndexedDB), and browser diagnostics for debugging.
 */
export class MapPage extends BasePage {
	constructor(page) {
		super(page);
		this.mapContainer = "[data-map-page]";
		this.trustBadge = '[data-testid="trust-badge"]';
		this.authGate = '[data-testid="map-auth-gate"]';
	}

	async gotoMap() {
		await this.page.goto("/map");
		await this.page.waitForLoadState("domcontentloaded");
	}

	async waitForTrustBadge(timeout = 10000) {
		await this.page.waitForSelector(this.trustBadge, { timeout });
	}

	trustBadgeLocator() {
		return this.page.locator(this.trustBadge);
	}

	/**
	 * Reads all state exposed via data-* attributes on TrustBadge.
	 * Assumes badge is visible.
	 */
	async getTrustBadgeState() {
		const badge = this.trustBadgeLocator();
		await expect(badge).toBeVisible();

		const trustRaw = await badge.getAttribute("data-trust-score");
		const flagsRaw = (await badge.getAttribute("data-flags")) ?? "";
		const status = await badge.getAttribute("data-status");

		return {
			status,
			trustScore: trustRaw ? Number.parseInt(trustRaw, 10) : 0,
			botSuspected: (await badge.getAttribute("data-bot-suspected")) === "true",
			flags: flagsRaw.split(",").filter(Boolean),
			fingerprint: (await badge.getAttribute("data-fingerprint")) ?? "",
			sub: (await badge.getAttribute("data-sub")) ?? "",
			error: (await badge.getAttribute("data-error")) ?? "",
			powRan: (await badge.getAttribute("data-pow-ran")) === "true",
		};
	}

	async waitForStatus(expectedStatus, timeout = 20000) {
		await expect(this.trustBadgeLocator()).toHaveAttribute(
			"data-status",
			expectedStatus,
			{ timeout },
		);
	}

	async waitForReady(timeout = 20000) {
		await this.waitForStatus("ready", timeout);
	}

	// ---- Browser state inspection ----

	async getLocalStorage(key) {
		return await this.page.evaluate((k) => localStorage.getItem(k), key);
	}

	async getAllLocalStorage() {
		return await this.page.evaluate(() => {
			const result = {};
			for (let i = 0; i < localStorage.length; i++) {
				const k = localStorage.key(i);
				result[k] = localStorage.getItem(k);
			}
			return result;
		});
	}

	async hasIndexedDB(dbName) {
		return await this.page.evaluate(async (name) => {
			if (!("databases" in indexedDB)) return false;
			const dbs = await indexedDB.databases();
			return dbs.some((db) => db.name === name);
		}, dbName);
	}

	async getIndexedDBKeyCount(dbName, storeName = "keys") {
		return await this.page.evaluate(
			async ({ dbName, storeName }) => {
				return new Promise((resolve) => {
					const req = indexedDB.open(dbName);
					req.onerror = () => resolve(-1);
					req.onsuccess = () => {
						const db = req.result;
						if (!db.objectStoreNames.contains(storeName)) {
							resolve(0);
							return;
						}
						const tx = db.transaction(storeName, "readonly");
						const countReq = tx.objectStore(storeName).count();
						countReq.onsuccess = () => resolve(countReq.result);
						countReq.onerror = () => resolve(-1);
					};
				});
			},
			{ dbName, storeName },
		);
	}

	/**
	 * Comprehensive diagnostic dump for failure analysis.
	 * Captures: URL, browser env, secure context, crypto availability,
	 * localStorage, IndexedDB databases, TrustBadge attributes,
	 * MapAuthGate presence.
	 */
	async getDiagnostics() {
		return await this.page.evaluate(async () => {
			const result = {
				url: location.href,
				webdriver: navigator.webdriver,
				isSecureContext: window.isSecureContext,
				hasCryptoSubtle: Boolean(window.crypto?.subtle),
				hasCryptoRandomUUID: typeof window.crypto?.randomUUID === "function",
				hasIndexedDB: typeof indexedDB !== "undefined",
				hasWorker: typeof Worker !== "undefined",
				hasLeaflet: Boolean(window.L),
				localStorage: {},
				indexedDB: [],
				trustBadge: null,
				hasMapPage: Boolean(document.querySelector("[data-map-page]")),
				hasAuthGate: Boolean(
					document.querySelector('[data-testid="map-auth-gate"]'),
				),
			};

			try {
				for (let i = 0; i < localStorage.length; i++) {
					const k = localStorage.key(i);
					result.localStorage[k] = localStorage.getItem(k);
				}
			} catch (e) {
				result.localStorage.error = e.message;
			}

			try {
				if (indexedDB.databases) {
					result.indexedDB = await indexedDB.databases();
				}
			} catch (e) {
				result.indexedDB = [{ error: e.message }];
			}

			const badge = document.querySelector('[data-testid="trust-badge"]');
			if (badge) {
				result.trustBadge = {
					status: badge.getAttribute("data-status"),
					trustScore: badge.getAttribute("data-trust-score"),
					botSuspected: badge.getAttribute("data-bot-suspected"),
					flags: badge.getAttribute("data-flags"),
					error: badge.getAttribute("data-error"),
					fingerprint: badge.getAttribute("data-fingerprint"),
					sub: badge.getAttribute("data-sub"),
					powRan: badge.getAttribute("data-pow-ran"),
					textContent: badge.textContent,
				};
			}

			return result;
		});
	}
}
