"use client";

import { useCallback, useEffect, useState } from "react";

export interface Product {
	id: number;
	name: string;
	price: number;
	category: string;
	description: string;
	image: string;
}

const PRODUCTS_URL =
	"https://raw.githubusercontent.com/fl2761009/passwordly/main/tmp/products.json";

export function useProducts() {
	const [products, setProducts] = useState<Product[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const loadProducts = useCallback(async () => {
		setIsLoading(true);
		setError(null);
		try {
			// cache: "no-store" — для браузера; ?t= — для CDN GitHub Raw
			// (Raw отдаётся через CDN, у него свой кеш ~5 мин).
			// Оставляем оба: разные слои кеширования.
			const url = `${PRODUCTS_URL}?t=${Date.now()}`;
			const res = await fetch(url, { cache: "no-store" });
			if (!res.ok) {
				throw new Error(`Failed to load products: ${res.status}`);
			}
			const data: Product[] = await res.json();
			setProducts(data);
		} catch (err) {
			console.error("[useProducts] Error:", err);
			setError(
				err instanceof Error ? err.message : "Ошибка загрузки продуктов",
			);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		loadProducts();
	}, [loadProducts]);

	return { products, isLoading, error, reload: loadProducts };
}
