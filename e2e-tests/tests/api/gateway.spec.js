import { expect, test } from "@playwright/test";

const GATEWAY_URL = "http://localhost:4000";

test.describe("Gateway Proxy — products API", () => {
	test("should proxy GET /api/products", async ({ request }) => {
		await test.step("Request all products via gateway", async () => {
			const response = await request.get(GATEWAY_URL + "/api/products");
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data).toHaveProperty("products");
			expect(Array.isArray(data.products)).toBe(true);
			expect(data.products.length).toBeGreaterThan(0);
		});
	});

	test("should proxy products with category filter", async ({ request }) => {
		await test.step("Request products filtered by category", async () => {
			const response = await request.get(
				GATEWAY_URL + "/api/products?category=electronics",
			);
			expect(response.status()).toBe(200);
			const data = await response.json();
			data.products.forEach((p) => expect(p.category).toBe("electronics"));
		});
	});

	test("should proxy products with home category", async ({ request }) => {
		await test.step("Request products filtered by home category", async () => {
			const response = await request.get(
				GATEWAY_URL + "/api/products?category=home",
			);
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data.products.length).toBeGreaterThan(0);
			data.products.forEach((p) => expect(p.category).toBe("home"));
		});
	});

	test("should return empty array for non-existent category", async ({
		request,
	}) => {
		await test.step("Request products with non-existent category", async () => {
			const response = await request.get(
				GATEWAY_URL + "/api/products?category=garden",
			);
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data.products).toEqual([]);
		});
	});

	test("should proxy single product by id", async ({ request }) => {
		await test.step("GET /api/products/1 via gateway", async () => {
			const response = await request.get(GATEWAY_URL + "/api/products/1");
			expect(response.status()).toBe(200);
			const data = await response.json();
			expect(data).toHaveProperty("product");
			expect(data.product.name).toBe("Laptop Pro");
		});
	});

	test("should return 404 for non-existent product", async ({ request }) => {
		await test.step("GET /api/products/999 via gateway", async () => {
			const response = await request.get(GATEWAY_URL + "/api/products/999");
			expect(response.status()).toBe(404);
		});
	});
});
