import { expect, test } from "@playwright/test";

const AUTH_URL = "http://localhost:4001";
const GATEWAY_URL = "http://localhost:4000";

test.describe("Auth API — direct (api-auth)", () => {
	test("should issue a token for a valid user", async ({ request }) => {
		await test.step("POST /api/auth/token with valid email", async () => {
			const response = await request.post(AUTH_URL + "/api/auth/token", {
				data: { email: "alice@example.com" },
			});
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data).toHaveProperty("token");
			expect(data.user.name).toBe("Alice");
			expect(data.user.email).toBe("alice@example.com");
		});
	});

	test("should reject an invalid email", async ({ request }) => {
		await test.step("POST /api/auth/token with invalid email", async () => {
			const response = await request.post(AUTH_URL + "/api/auth/token", {
				data: { email: "nobody@example.com" },
			});
			expect(response.status()).toBe(401);
			const data = await response.json();
			expect(data).toHaveProperty("error");
		});
	});

	test("should validate token and return profile", async ({ request }) => {
		await test.step("Get token for Bob", async () => {
			const loginRes = await request.post(AUTH_URL + "/api/auth/token", {
				data: { email: "bob@example.com" },
			});
			expect(loginRes.status()).toBe(200);
			const { token } = await loginRes.json();

			await test.step("GET /api/auth/profile with valid token", async () => {
				const profileRes = await request.get(AUTH_URL + "/api/auth/profile", {
					headers: { authorization: `Bearer ${token}` },
				});
				expect(profileRes.status()).toBe(200);
				const data = await profileRes.json();
				expect(data.user.name).toBe("Bob");
			});
		});
	});

	test("should reject missing token on profile", async ({ request }) => {
		await test.step("GET /api/auth/profile without Authorization header", async () => {
			const response = await request.get(AUTH_URL + "/api/auth/profile");
			expect(response.status()).toBe(401);
		});
	});
});

test.describe("Auth API — via gateway proxy", () => {
	test("should proxy token request successfully", async ({ request }) => {
		await test.step("POST /api/auth/token via gateway", async () => {
			const response = await request.post(GATEWAY_URL + "/api/auth/token", {
				data: { email: "alice@example.com" },
			});
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data).toHaveProperty("token");
		});
	});

	test("should proxy profile validation", async ({ request }) => {
		await test.step("Get token via gateway", async () => {
			const loginRes = await request.post(GATEWAY_URL + "/api/auth/token", {
				data: { email: "bob@example.com" },
			});
			const { token } = await loginRes.json();

			await test.step("GET /api/auth/profile via gateway", async () => {
				const profileRes = await request.get(
					GATEWAY_URL + "/api/auth/profile",
					{
						headers: { authorization: `Bearer ${token}` },
					},
				);
				expect(profileRes.status()).toBe(200);
				const data = await profileRes.json();
				expect(data.user.name).toBe("Bob");
			});
		});
	});
});
