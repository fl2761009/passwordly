"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
	{ href: "/", label: "Главная", icon: "🎮" },
	{ href: "/map", label: "Карта", icon: "🗺️" },
];

export function MobileBottomNav() {
	const pathname = usePathname();

	return (
		<nav className="app-bottom-nav" aria-label="Основная навигация">
			<ul className="grid grid-cols-2">
				{NAV_ITEMS.map((item) => {
					const active =
						item.href === "/"
							? pathname === "/"
							: pathname.startsWith(item.href);
					return (
						<li key={item.href}>
							<Link
								href={item.href}
								aria-current={active ? "page" : undefined}
								className={`flex flex-col items-center justify-center gap-0.5
								            h-14 text-xs font-medium transition-colors
								            ${active ? "text-blue-600" : "text-neutral-500"}`}
							>
								<span className="text-xl" aria-hidden="true">
									{item.icon}
								</span>
								<span>{item.label}</span>
							</Link>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
