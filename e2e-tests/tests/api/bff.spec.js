import { expect, test } from "@playwright/test";

const BFF_URL = "http://localhost:3000";

test.describe("BFF API — web feed", () => {
	test("should return web-optimized feed", async ({ request }) => {
		await test.step("GET /api/feed without client type", async () => {
			const response = await request.get(BFF_URL + "/api/feed");
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data).toHaveProperty("products");
			expect(data).toHaveProperty("title");
			expect(Array.isArray(data.products)).toBe(true);
		});
	});

	test("should include full product data for web", async ({ request }) => {
		await test.step("Verify web products have description and image", async () => {
			const response = await request.get(BFF_URL + "/api/feed");
			const data = await response.json();
			expect(data.products[0]).toHaveProperty("description");
			expect(data.products[0]).toHaveProperty("image");
		});
	});
});

test.describe("BFF API — mobile feed (SDUI)", () => {
	test("should return mobile-optimized JSON", async ({ request }) => {
		await test.step("GET /api/feed with X-Client-Type: mobile", async () => {
			const response = await request.get(BFF_URL + "/api/feed", {
				headers: { "X-Client-Type": "mobile" },
			});
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data).toHaveProperty("screen", "home");
			expect(data).toHaveProperty("meta");
			expect(data).toHaveProperty("products");
		});
	});

	test("should exclude heavy fields for mobile", async ({ request }) => {
		await test.step("Verify mobile products lack description and image", async () => {
			const response = await request.get(BFF_URL + "/api/feed", {
				headers: { "X-Client-Type": "mobile" },
			});
			const data = await response.json();
			expect(data.products[0]).not.toHaveProperty("description");
			expect(data.products[0]).not.toHaveProperty("image");
			expect(data.products[0]).toHaveProperty("id");
			expect(data.products[0]).toHaveProperty("name");
			expect(data.products[0]).toHaveProperty("price");
			expect(data.products[0]).toHaveProperty("category");
		});
	});

	test("should include meta with total count for mobile", async ({
		request,
	}) => {
		await test.step("Verify meta.total matches product count", async () => {
			const response = await request.get(BFF_URL + "/api/feed", {
				headers: { "X-Client-Type": "mobile" },
			});
			const data = await response.json();
			expect(data.meta.total).toBe(data.products.length);
		});
	});

	test("should return fewer fields for mobile than web", async ({
		request,
	}) => {
		await test.step("Compare field counts between web and mobile", async () => {
			const webRes = await request.get(BFF_URL + "/api/feed");
			const webData = await webRes.json();

			const mobileRes = await request.get(BFF_URL + "/api/feed", {
				headers: { "X-Client-Type": "mobile" },
			});
			const mobileData = await mobileRes.json();

			const webKeys = Object.keys(webData.products[0]);
			const mobileKeys = Object.keys(mobileData.products[0]);
			expect(mobileKeys.length).toBeLessThan(webKeys.length);
		});
	});
});

test.describe("BFF API — SSR page", () => {
	test("should return HTML with products", async ({ request }) => {
		await test.step("GET / with Accept: text/html", async () => {
			const response = await request.get(BFF_URL + "/", {
				headers: { Accept: "text/html" },
			});
			expect(response.status()).toBe(200);
			const html = await response.text();
			expect(html).toContain("MyTests Store");
			expect(html).toContain("All Products");
			expect(html).toContain("Laptop Pro");
			expect(html).toContain("__INITIAL_STATE__");
		});
	});
});
