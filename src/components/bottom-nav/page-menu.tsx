import { LayoutGrid, Menu, Settings, Sparkles } from "lucide-react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<NavButton
					size="lg"
					aria-label="Open page menu"
					className="w-auto gap-1 rounded-full px-3"
				>
					<Menu data-icon="inline-start" />
					Menu
				</NavButton>
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="start" sideOffset={10}>
				<DropdownMenuGroup>
					<DropdownMenuRadioGroup value={activePage} onValueChange={setPage}>
						{pages
							.filter(({ showInMenu }) => showInMenu)
							.map((page) => {
								const Icon = PAGE_ICONS[page.icon];
								return (
									<DropdownMenuRadioItem key={page.id} value={page.id}>
										<Icon />
										{page.label}
									</DropdownMenuRadioItem>
								);
							})}
					</DropdownMenuRadioGroup>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
