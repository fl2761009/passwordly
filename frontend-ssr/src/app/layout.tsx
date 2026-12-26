import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/shared/AuthProvider";
import { LayoutSwitcher } from "@/components/shared/LayoutSwitcher";
import "./globals.css";

export const metadata: Metadata = {
	title: {
		default: "Pocketly",
		template: "%s | Pocketly",
	},
	description: "Explore, connect, enjoy",
	applicationName: "Pocketly",
};

export const viewport: Viewport = {
	width: "device-width",
	initialScale: 1,
	viewportFit: "cover",
	themeColor: "#ffffff",
	// Приложение не поддерживает dark mode — явно фиксируем,
	// чтобы браузеры не «затемняли» его сами.
	colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="ru">
			<body>
				<a
					href="#main"
					className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-toast focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg"
				>
					К содержимому
				</a>
				<AuthProvider>
					<LayoutSwitcher>{children}</LayoutSwitcher>
				</AuthProvider>
			</body>
		</html>
	);
}
