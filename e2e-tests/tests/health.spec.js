import { expect, test } from "@playwright/test";

const SERVICES = [
	{ name: "api-auth", url: "http://localhost:4001/health" },
	{ name: "api-main", url: "http://localhost:4002/health" },
	{ name: "api-gateway", url: "http://localhost:4000/health" },
	{ name: "frontend-ssr", url: "http://localhost:3000/health" },
];

test.describe("Health Checks", () => {
	for (const svc of SERVICES) {
		test(`${svc.name} should return healthy`, async () => {
			const response = await fetch(svc.url);
			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.service).toBe(svc.name);
			expect(data.status).toBe("ok");
		});
	}
});
