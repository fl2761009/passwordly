import type { Config } from "tailwindcss";

const config: Config = {
	content: ["./src/**/*.{ts,tsx,mdx}"],
	theme: {
		extend: {
			minHeight: { tap: "44px" },
			minWidth: { tap: "44px" },
			zIndex: {
				nav: "30",
				header: "40",
				modal: "1000",
				toast: "1100",
			},
		},
	},
	plugins: [],
};

export default config;
