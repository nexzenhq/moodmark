import { useEffect, useRef, useState } from "react";
import { LayoutGrid, Menu, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PAGE_LABELS, PAGES, usePage, type Page } from "@/hooks/use-page";

const PAGE_ICONS: Record<Page, typeof LayoutGrid> = {
	board: LayoutGrid,
	explore: Sparkles,
	settings: Settings,
};

export function PageMenu() {
	const { page, setPage } = usePage();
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
		<div
			ref={rootRef}
			className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2"
		>
			{open && (
				<div
					role="menu"
					className="absolute bottom-[calc(100%+8px)] left-1/2 flex w-44 -translate-x-1/2 flex-col gap-0.5 rounded-2xl border border-border bg-card/90 p-1 shadow-lg backdrop-blur-xl"
				>
					{PAGES.map((id) => {
						const Icon = PAGE_ICONS[id];
						const active = page === id;
						return (
							<button
								key={id}
								type="button"
								role="menuitem"
								onClick={() => {
									setPage(id);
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
								{PAGE_LABELS[id]}
							</button>
						);
					})}
				</div>
			)}

			<div className="rounded-full border border-border bg-card/80 p-1 shadow-lg backdrop-blur-xl">
				<Button
					variant="ghost"
					size="lg"
					aria-haspopup="menu"
					aria-expanded={open}
					aria-label="Open page menu"
					onClick={() => setOpen((value) => !value)}
					className="rounded-full px-3"
				>
					<Menu data-icon="inline-start" />
					Menu
				</Button>
			</div>
		</div>
	);
}
