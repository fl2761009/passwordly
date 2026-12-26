import { expect, test } from "@playwright/test";
import {
	disableWebdriverFlag,
	dumpHybridDiagnostics,
	setupLoggedInMapSession,
} from "../../fixtures/hybrid-helpers.js";
import { MapPage } from "../../pages/MapPage.js";

test.describe("Карта — гибридная авторизация (4 слоя)", () => {
	// Прогрев dev-сервера: первый запрос к /map компилирует страницу
	// (~15-30s на Next dev). Без этого тесты 1 и 2 могут упасть по
	// таймауту на холодном старте.
	//
	// ВАЖНО: НЕ используем waitForLoadState("networkidle") —
	// (а) deprecated с Playwright 1.44;
	// (б) зависает на /map: Leaflet грузит тайлы с tile.openstreetmap.org
	//     непрерывно, сеть никогда не становится idle.
	// Компиляция завершается по факту ответа на goto.
	test.beforeAll(async ({ browser }) => {
		test.setTimeout(120_000); // хук-бюджет с запасом
		try {
			const ctx = await browser.newContext();
			const page = await ctx.newPage();
			await page.goto("http://localhost:3000/map", { timeout: 90_000 });
			await ctx.close();
		} catch (e) {
			// warmup — best-effort, не валим suite
			console.log("[warmup] failed (non-fatal):", e.message);
		}
	});

	const installConsoleCapture = (page) => {
		page.on("console", (msg) => {
			const type = msg.type();
			const text = msg.text();
			if (type === "error" || type === "warning") {
				console.log(`[browser ${type}] ${text}`);
			} else if (text.includes("[hybrid-auth]")) {
				console.log(`[hybrid-pipeline] ${text}`);
			}
		});
		page.on("pageerror", (err) => {
			console.error("[pageerror]", err.message);
		});
	};

	const attachDiagnosticsOnFailure = async (page, testInfo) => {
		if (testInfo.status === testInfo.expectedStatus) return;
		try {
			await page.waitForTimeout(100);
			const diag = await dumpHybridDiagnostics(page);
			console.log(`===== HYBRID DIAGNOSTICS for "${testInfo.title}" =====`);
			console.log(JSON.stringify(diag, null, 2));
			console.log("===== END DIAGNOSTICS =====");
			await testInfo.attach("hybrid-diagnostics", {
				body: JSON.stringify(diag, null, 2),
				contentType: "application/json",
			});
		} catch (e) {
			console.log("[afterEach] diagnostics failed:", e.message);
		}
	};

	test.describe("Авторизован под тестовым пользователем", () => {
		test.beforeEach(async ({ page }) => {
			await setupLoggedInMapSession(page);
			installConsoleCapture(page);
		});

		test.afterEach(async ({ page }, testInfo) => {
			await attachDiagnosticsOnFailure(page, testInfo);
		});

		test("бейдж доверия (Trust Badge) отображается, а пайплайн переходит в статус ready", async ({
			page,
		}) => {
			// Страховка от медленного CI: PoW (1-3s) + IDB + fingerprint + sign.
			// Дефолтные 30s могут не хватить, если compile всё же не прогрелся.
			test.setTimeout(60_000);

			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForTrustBadge();

			const initial = await mapPage.getTrustBadgeState();
			expect(
				["provisional", "ready"],
				`Ожидали provisional/ready, получили: ${JSON.stringify(initial)}`,
			).toContain(initial.status);
			expect(
				initial.error,
				`Pipeline error on fast path: ${initial.error}`,
			).toBe("");

			await mapPage.waitForReady(20000);

			const state = await mapPage.getTrustBadgeState();
			expect(state.error, `Pipeline error: ${state.error}`).toBe("");
			expect(state.status).toBe("ready");
			expect(state.trustScore).toBeGreaterThanOrEqual(0);
			expect(state.trustScore).toBeLessThanOrEqual(100);
			expect(state.fingerprint).toMatch(/^[0-9a-f]{64}$/);
			expect(state.sub.length).toBeGreaterThan(0);
		});

		test("headless-окружение определяется как подозрение на бота", async ({
			page,
		}) => {
			test.setTimeout(60_000);

			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForReady(20000);

			const state = await mapPage.getTrustBadgeState();
			expect(state.error, `Pipeline error: ${state.error}`).toBe("");

			// Playwright headless: navigator.webdriver = true
			expect(state.flags).toContain("webdriver");
			expect(state.botSuspected).toBe(true);
			expect(state.trustScore).toBeLessThan(100);
		});

		test("sessionUuid сохраняется в localStorage после перезагрузки страницы", async ({
			page,
		}) => {
			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForReady(20000);

			const uuid1 = await mapPage.getLocalStorage("pocketly.hybrid.uuid");
			expect(uuid1).toBeTruthy();
			expect(uuid1).toMatch(/^[0-9a-f-]{36}$/);

			await page.reload();
			await mapPage.waitForReady(20000);

			const uuid2 = await mapPage.getLocalStorage("pocketly.hybrid.uuid");
			expect(uuid2).toBe(uuid1);
		});

		test("IndexedDB сохраняет пару ключей ECDSA после первой загрузки", async ({
			page,
		}) => {
			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForReady(20000);

			const hasDb = await mapPage.hasIndexedDB("pocketly-hybrid-auth");
			expect(hasDb, "IndexedDB 'pocketly-hybrid-auth' not found").toBe(true);

			const keyCount = await mapPage.getIndexedDBKeyCount(
				"pocketly-hybrid-auth",
			);
			expect(keyCount).toBeGreaterThanOrEqual(1);
		});

		test("фингерпринт (fingerprint) остается неизменным после перезагрузки", async ({
			page,
		}) => {
			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForReady(20000);
			const fp1 = (await mapPage.getTrustBadgeState()).fingerprint;
			expect(fp1, "Fingerprint is empty on first load").toBeTruthy();

			await page.reload();
			await mapPage.waitForReady(20000);
			const fp2 = (await mapPage.getTrustBadgeState()).fingerprint;

			expect(fp2).toBe(fp1);
		});

		test("статус бейджа доверия переходит из provisional в ready", async ({
			page,
		}) => {
			test.setTimeout(60_000);

			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForTrustBadge();

			const initial = await mapPage.getTrustBadgeState();
			expect(
				["provisional", "ready"],
				`Ожидали provisional/ready, получили: ${JSON.stringify(initial)}`,
			).toContain(initial.status);

			await mapPage.waitForReady(20000);
			const final = await mapPage.getTrustBadgeState();
			expect(final.error, `Pipeline error: ${final.error}`).toBe("");
			expect(final.status).toBe("ready");
		});
	});

	test.describe("Чистый браузер (флаг webdriver переопределен)", () => {
		test.beforeEach(async ({ page }) => {
			await disableWebdriverFlag(page);
			await setupLoggedInMapSession(page);
			installConsoleCapture(page);
		});

		test.afterEach(async ({ page }, testInfo) => {
			await attachDiagnosticsOnFailure(page, testInfo);
		});

		test("флаг webdriver отсутствует в списке флагов", async ({ page }) => {
			test.setTimeout(60_000);

			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForReady(20000);

			const state = await mapPage.getTrustBadgeState();
			expect(state.error, `Pipeline error: ${state.error}`).toBe("");
			expect(state.flags).not.toContain("webdriver");
		});

		test("рейтинг доверия (trust score) выше, чем в стандартном headless-режиме", async ({
			page,
		}) => {
			test.setTimeout(60_000);

			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await mapPage.waitForReady(20000);

			const state = await mapPage.getTrustBadgeState();
			expect(state.error, `Pipeline error: ${state.error}`).toBe("");
			// После фикса bot-check.ts (STRONG_SIGNALS = [webdriver, zero-window]):
			// headless: webdriver + software-gpu → trustScore 40
			// clean:    software-gpu              → trustScore 70
			expect(state.trustScore).toBeGreaterThan(55);
		});
	});

	test.describe("Не авторизован (Option B: провайдер смонтирован всегда)", () => {
		test("TrustBadge не рендерится, но pipeline работает", async ({ page }) => {
			await page.route("**/api/geo/**", (route) =>
				route.fulfill({
					status: 200,
					contentType: "application/json",
					body: JSON.stringify({ pins: [] }),
				}),
			);

			const mapPage = new MapPage(page);
			await mapPage.gotoMap();
			await page.waitForTimeout(500);

			// TrustBadge живёт в MapContent, а он не рендерится без currentUser
			expect(await mapPage.trustBadgeLocator().count()).toBe(0);

			// Option B: HybridAuthProvider смонтирован до проверки currentUser,
			// значит pipeline запустился и UUID создан
			const uuid = await mapPage.getLocalStorage("pocketly.hybrid.uuid");
			expect(uuid).toBeTruthy();
			expect(uuid).toMatch(/^[0-9a-f-]{36}$/);
		});
	});
});
