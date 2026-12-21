/** @type {import('next').NextConfig} */
const nextConfig = {
	// Output standalone для деплоя как единый Node.js сервер (Татнет)
	output: "standalone",

	// Отключаем тяжелую оптимизацию изображений (sharp) — нагружает CPU в контейнере
	images: {
		unoptimized: true,
	},

	// Конфигурация для Capacitor (режим server.url)
	async rewrites() {
		return [
			// BFF-трансформации для мобильного веб (если нужно)
			{
				source: "/api/bff/:path*",
				destination: "http://localhost:3001/:path*",
			},
		];
	},

	// Headers для кэширования (ISR)
	async headers() {
		return [
			{
				source: "/products/:path*",
				headers: [
					{
						key: "Cache-Control",
						value: "public, s-maxage=31536000, stale-while-revalidate=60",
					},
				],
			},
			{
				source: "/blog/:path*",
				headers: [
					{
						key: "Cache-Control",
						value: "public, s-maxage=31536000, stale-while-revalidate=60",
					},
				],
			},
		];
	},
};

export default nextConfig;
