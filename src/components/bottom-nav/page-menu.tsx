import { useEffect, useRef, useState } from "react";
import { LayoutGrid, Menu, Settings, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePage } from "@/hooks/use-pages";
import type { PageIconName } from "@/entrypoints/moodmarks/pages";
import { NavButton } from "./nav-button";

const PAGE_ICONS: Record<PageIconName, typeof LayoutGrid> = {
	"layout-grid": LayoutGrid,
	sparkles: Sparkles,
	settings: Settings,
};

export function PageMenu() {
	const { id: activePage, pages, setPage } = usePage();
	const [open, setOpen] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;

		const onPointerDown = (event: PointerEvent) => {
			if (!rootRef.current?.contains(event.target as Node)) {
				setOpen(false);
			}
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") setOpen(false);
		};

		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [open]);

	return (
		<div ref={rootRef} className="relative">
			{open && (
				<div
					role="menu"
					className="absolute bottom-[calc(100%+10px)] left-0 z-50 flex w-44 flex-col gap-0.5 rounded-2xl border border-border bg-card/90 p-1 shadow-lg backdrop-blur-xl"
				>
					{pages
						.filter(({ showInMenu }) => showInMenu)
						.map((page) => {
							const Icon = PAGE_ICONS[page.icon];
							const active = activePage === page.id;
							return (
								<button
									key={page.id}
									type="button"
									role="menuitem"
									onClick={() => {
										setPage(page.id);
										setOpen(false);
									}}
									className={cn(
										"flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-colors",
										active
											? "bg-primary/15 text-primary"
											: "text-foreground/80 hover:bg-foreground/8 hover:text-foreground",
									)}
								>
									<Icon className="size-4" />
									{page.label}
								</button>
							);
						})}
				</div>
			)}

			<NavButton
				size="lg"
				aria-haspopup="menu"
				aria-expanded={open}
				aria-label="Open page menu"
				onClick={() => setOpen((value) => !value)}
				className="w-auto gap-1 rounded-full px-3"
			>
				<Menu data-icon="inline-start" />
				Menu
			</NavButton>
		</div>
	);
}
