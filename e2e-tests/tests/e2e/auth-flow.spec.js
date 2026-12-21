import { test } from "@playwright/test";
import { AuthPage } from "../../pages/AuthPage.js";

test.describe("E2E — Authentication Flow", () => {
	test("should log in as Alice and see her name in status", async ({
		page,
	}) => {
		const authPage = new AuthPage(page);

		await test.step("Navigate to client app", async () => {
			await authPage.goto("/");
		});

		await test.step("Enter email and click Login", async () => {
			await authPage.login("alice@example.com");
		});

		await test.step("Verify Alice is logged in", async () => {
			await authPage.expectLoggedInAs("Alice");
		});
	});

	test("should log in as Bob and see his name in status", async ({ page }) => {
		const authPage = new AuthPage(page);

		await test.step("Navigate to client app", async () => {
			await authPage.goto("/");
		});

		await test.step("Log in as Bob", async () => {
			await authPage.login("bob@example.com");
		});

		await test.step("Verify Bob is logged in", async () => {
			await authPage.expectLoggedInAs("Bob");
		});
	});
});
