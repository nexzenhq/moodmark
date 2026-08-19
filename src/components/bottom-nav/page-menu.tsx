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
import type { MoodmarkPageIconName } from "@/entrypoints/moodmarks/pages";
import { NavButton } from "./base/nav-button";

const PAGE_ICONS: Record<MoodmarkPageIconName, typeof LayoutGrid> = {
	"layout-grid": LayoutGrid,
	sparkles: Sparkles,
	settings: Settings,
};

export function PageMenu() {
	const { id: activePage, pages, setPage } = usePage();

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<NavButton aria-label="Open page menu" className="w-auto">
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
