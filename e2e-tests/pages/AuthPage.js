import { BasePage } from "./BasePage.js";

/**
 * Page Object for authentication flows.
 * Encapsulates login, profile display, and token handling.
 */
export class AuthPage extends BasePage {
	constructor(page) {
		super(page);
		this.emailInput = '[data-testid="email-input"]';
		this.loginButton = '[data-testid="login-button"]';
		this.userIndicator = '[data-testid="user-badge"]';
	}

	async login(email) {
		await this.fill(this.emailInput, email);
		await this.click(this.loginButton);
	}

	async expectLoggedInAs(name) {
		await this.expectVisible(this.userIndicator);
		await this.expectText(this.userIndicator, new RegExp(name, "i"));
	}
}
