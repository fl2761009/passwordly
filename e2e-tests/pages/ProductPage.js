import { expect } from "@playwright/test";
import { BasePage } from "./BasePage.js";

/**
 * Page Object for product browsing flows.
 * Encapsulates product grid, filtering, and product card interactions.
 */
export class ProductPage extends BasePage {
	constructor(page) {
		super(page);
		this.productGrid = '[data-testid="product-grid"]';
		this.productCards = '[data-testid="product-card"]';
		this.emptyState = '[data-testid="empty-state"]';
		this.heading = '[data-testid="products-heading"]';
	}

	async getProductCount() {
		return await this.page.locator(this.productCards).count();
	}

	async expectProductCount(expected) {
		await expect(this.page.locator(this.productCards)).toHaveCount(expected);
	}

	async expectHeadingContains(text) {
		await this.expectText(this.heading, new RegExp(text, "i"));
	}

	async expectProductVisible(name) {
		const card = this.page.locator(
			`${this.productCards}:has-text("${name}")`
		);
		await expect(card).toBeVisible();
	}

	async expectEmptyStateVisible() {
		await this.expectVisible(this.emptyState);
	}
}
