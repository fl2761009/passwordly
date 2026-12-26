"use client";

import { useProducts } from "@/hooks/useProducts";

type Product = ReturnType<typeof useProducts>["products"][number];

function ProductCard({ product }: { product: Product }) {
	return (
		<li>
			<article
				data-testid="product-card"
				className="card flex flex-col h-full"
			>
				<div
					className="aspect-square grid place-items-center text-5xl bg-neutral-100"
					aria-hidden="true"
				>
					📦
				</div>
				<div className="p-3 flex flex-col gap-1.5 flex-1">
					<h3
						data-testid="product-name"
						className="font-medium leading-tight line-clamp-2"
					>
						{product.name}
					</h3>
					<span
						data-testid="product-category"
						className="self-start text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600"
					>
						{product.category}
					</span>
					<p className="text-sm text-neutral-600 line-clamp-2">
						{product.description}
					</p>
					<div
						data-testid="product-price"
						className="mt-auto pt-2 text-lg font-semibold text-right"
					>
						${product.price}
					</div>
				</div>
			</article>
		</li>
	);
}

function ProductListSkeleton() {
	return (
		<ul
			className="grid gap-3 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
			aria-hidden="true"
		>
			{Array.from({ length: 8 }).map((_, i) => (
				<li key={i} className="card animate-pulse">
					<div className="aspect-square bg-neutral-100" />
					<div className="p-3 space-y-2">
						<div className="h-4 bg-neutral-100 rounded w-3/4" />
						<div className="h-3 bg-neutral-100 rounded w-1/2" />
						<div className="h-3 bg-neutral-100 rounded w-full" />
						<div className="h-5 bg-neutral-100 rounded w-1/3 ml-auto" />
					</div>
				</li>
			))}
		</ul>
	);
}

export default function HomePage() {
	const { products, isLoading, error } = useProducts();

	if (isLoading) {
		return (
			<div role="status" aria-live="polite" aria-busy="true">
				<h2 className="sr-only">Загрузка товаров…</h2>
				<ProductListSkeleton />
			</div>
		);
	}

	if (error) {
		return (
			<div role="alert" className="py-16 text-center text-red-600">
				Ошибка: {error}
			</div>
		);
	}

	if (products.length === 0) {
		return (
			<div
				data-testid="empty-state"
				className="py-16 text-center text-neutral-500"
			>
				Товары не найдены.
			</div>
		);
	}

	return (
		<section aria-labelledby="products-heading">
			<h2
				id="products-heading"
				data-testid="products-heading"
				className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3 px-1"
			>
				Все товары ({products.length})
			</h2>
			<ul
				data-testid="product-grid"
				className="grid gap-3 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
			>
				{products.map((product) => (
					<ProductCard key={product.id} product={product} />
				))}
			</ul>
		</section>
	);
}
