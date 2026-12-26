import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "./tests",
	globalTeardown: "./global-teardown.js",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : undefined,
	reporter: [["list"], ["html", { open: "never" }]],
	launchOptions: {
		args: ["--enable-automation"], // форсирует webdriver=true
	},
	use: {
		baseURL: "http://localhost:3000",
		headless: true,
		timeout: 30000,
		trace: "on-first-retry",
		screenshot: "only-on-failure",
	},

	webServer: [
		{
			command: "node index.js",
			cwd: "../api-auth",
			port: 4001,
			reuseExistingServer: !process.env.CI,
			timeout: 120000,
		},
		{
			command: "node index.js",
			cwd: "../api-main",
			port: 4002,
			reuseExistingServer: !process.env.CI,
			timeout: 120000,
		},
		{
			command: "node server.js",
			cwd: "../api-gateway",
			port: 4000,
			reuseExistingServer: !process.env.CI,
			timeout: 120000,
		},
		{
			command: "npm run dev",
			cwd: "../frontend-ssr",
			port: 3000,
			reuseExistingServer: !process.env.CI,
			timeout: 120000,
		},
	],
	projects: [
		{
			name: "api-integration",
			use: {
				headless: true,
			},
			testMatch: /tests\/api\/.*\.spec\.js/,
		},
		{
			name: "ssr-chrome",
			use: {
				...devices["Desktop Chrome"],
				channel: "msedge",
				baseURL: "http://localhost:3000",
			},
			testMatch: /tests\/e2e\/.*\.spec\.js|tests\/health\.spec\.js/,
		},
	],
});
