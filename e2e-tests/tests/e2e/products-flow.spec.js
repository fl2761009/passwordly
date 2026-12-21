import { test, expect } from "@playwright/test";
import { ProductPage } from "../../pages/ProductPage.js";

test.describe("E2E — Products Flow", () => {
	test("should display all products on the home page", async ({ page }) => {
		const productPage = new ProductPage(page);

		await test.step("Navigate to the home page", async () => {
			await productPage.goto("/");
		});

		await test.step("Verify heading is displayed", async () => {
			await productPage.expectHeadingContains("All Products");
		});

		await test.step("Verify all 5 products are visible", async () => {
			await productPage.expectProductCount(5);
		});

		await test.step("Verify specific products are visible", async () => {
			await productPage.expectProductVisible("Laptop Pro");
			await productPage.expectProductVisible("Wireless Mouse");
			await productPage.expectProductVisible("Coffee Maker");
		});
	});

	test("should show product details in cards", async ({ page }) => {
		const productPage = new ProductPage(page);

		await test.step("Navigate to the home page", async () => {
			await productPage.goto("/");
		});

		await test.step("Verify product cards contain expected elements", async () => {
			const cards = page.locator('[data-testid="product-card"]');
			const count = await cards.count();
			expect(count).toBeGreaterThan(0);

			// Check first card has required structure
			const firstCard = cards.first();
			await expect(firstCard.locator('[data-testid="product-name"]')).toBeVisible();
			await expect(firstCard.locator('[data-testid="product-price"]')).toBeVisible();
			await expect(firstCard.locator('[data-testid="product-category"]')).toBeVisible();
		});
	});

	test("should render __INITIAL_STATE__ in page source", async ({ page }) => {
		await test.step("Navigate to the home page", async () => {
			await page.goto("/");
			await page.waitForLoadState("networkidle");
		});

		await test.step("Verify SSR state is embedded", async () => {
			const content = await page.content();
			expect(content).toContain("__INITIAL_STATE__");
			expect(content).toContain("MyTests Store");
		});
	});
});
