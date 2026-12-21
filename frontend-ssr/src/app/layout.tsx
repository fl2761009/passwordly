import type { Metadata } from "next";
import { LayoutSwitcher } from "@/components/shared/LayoutSwitcher";
import "./globals.css";

export const metadata: Metadata = {
	title: "Frontend SSR",
	description: "Next.js application with Capacitor support",
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="ru">
			<body>
				<LayoutSwitcher>{children}</LayoutSwitcher>
			</body>
		</html>
	);
}
