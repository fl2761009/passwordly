/**
 * Setup helpers for hybrid-auth E2E tests.
 *
 * In static mode (output: 'export') authentication is handled by
 * StaticIdentityAdapter, which:
 *   - stores the current session in localStorage['pocketly.session'] = { username }
 *   - loads users from tmp/users.json (or GitHub Raw in prod)
 *   - has no HTTP auth endpoints (/api/auth/* is server-mode only)
 *
 * In server mode (api-auth backend) the flow would be:
 *   - localStorage['pocketly.auth.token'] + ['pocketly.auth.user']
 *   - GET /api/auth/profile on restore()
 *   - POST /api/auth/token on login()
 *
 * Keep this in mind if you switch modes later — for now, tests run
 * against static mode.
 */

import { MapPage } from "../pages/MapPage.js";

export const TEST_USER = {
	username: "testuser",
	displayName: "Test User",
	role: "user",
};

const SESSION_STORAGE_KEY = "pocketly.session";

/**
 * Pre-populates localStorage with a static-mode session and mocks
 * every network dependency of /map so tests focus on client-side
 * hybrid-pipeline behaviour, not on GitHub availability.
 *
 * After this runs, restoring the page shows MapContent +
 * HybridAuthProvider + TrustBadge for TEST_USER.
 */
export async function setupLoggedInMapSession(page, user = TEST_USER) {
	// 1. users.json — read by StaticIdentityAdapter.loadUsers(),
	//    which is called both on restore() and login().
	//    Route pattern covers both GitHub Raw and local paths.
	await page.route("**/tmp/users.json*", (route) =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([
				{
					username: user.username,
					displayName: user.displayName,
					role: user.role,
					// restore() only reads username; hash/salt are ignored until login()
					algo: "scrypt",
					salt: "00".repeat(16),
					hash: "00".repeat(64),
				},
			]),
		}),
	);

	// 2. /api/geo/** — pins list + mutation endpoints
	await page.route("**/api/geo/**", async (route) => {
		const url = new URL(route.request().url());
		const isPinsGet =
			route.request().method() === "GET" && url.pathname.endsWith("/pins");
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify(isPinsGet ? { pins: [] } : {}),
		});
	});

	// 3. Seed localStorage with a static-mode session:
	//    StaticIdentityAdapter.readStoredUsername() reads
	//    JSON.parse(localStorage['pocketly.session']).username.
	await page.addInitScript(
		({ sessionKey, username }) => {
			localStorage.setItem(sessionKey, JSON.stringify({ username }));
		},
		{ sessionKey: SESSION_STORAGE_KEY, username: user.username },
	);
}

/**
 * Overrides navigator.webdriver = false to simulate a "real" browser.
 * Use to test the non-bot path of the anti-bot layer.
 */
export async function disableWebdriverFlag(page) {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "webdriver", {
			get: () => false,
			configurable: true,
		});
	});
}

/**
 * Collects hybrid-auth diagnostics from the page for failure analysis.
 */
export async function dumpHybridDiagnostics(page) {
	try {
		const mapPage = new MapPage(page);
		return await mapPage.getDiagnostics();
	} catch (e) {
		return { error: `dumpHybridDiagnostics failed: ${e.message}` };
	}
}
