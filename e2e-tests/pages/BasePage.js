import { expect } from "@playwright/test";

/**
 * Base page object with common actions.
 */
export class BasePage {
	constructor(page) {
		this.page = page;
	}

	async goto(path = "/") {
		await this.page.goto(path);
		await this.page.waitForLoadState("networkidle");
	}

	async waitForSelector(selector, timeout = 10000) {
		await this.page.waitForSelector(selector, { timeout });
	}

	async click(selector) {
		await this.page.click(selector);
	}

	async fill(selector, value) {
		await this.page.fill(selector, value);
	}

	async getText(selector) {
		return await this.page.locator(selector).textContent();
	}

	async expectVisible(selector) {
		await expect(this.page.locator(selector)).toBeVisible();
	}

	async expectText(selector, text) {
		await expect(this.page.locator(selector)).toHaveText(text);
	}
}
