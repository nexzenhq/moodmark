import { useState } from "react";
import { Heart, Tags, BrushCleaning } from "lucide-react";
import {
	NavDropdown,
	NavDropdownContent,
	NavDropdownGroup,
	NavDropdownTrigger,
} from "@/components/bottom-nav/base/nav-dropdown";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";
import { ScrollArea } from "@/components/ui/scroll-area";
const MOCK_TAGS = [
	"design",
	"creative",
	"colorful",
	"light",
	"dark",
	"Minimal",
	"tools",
	"dashboard",
	"eComm",
	"icon",
	"clients",
	"inspirations",
	"portfolios",
] as const;

type TagName = (typeof MOCK_TAGS)[number];

const INITIAL_SELECTED: TagName[] = ["design", "dark", "tools"];

export function TagsMenu() {
	const [selectedTags, setSelectedTags] = useState<TagName[]>(INITIAL_SELECTED);

	const handleToggleTag = (tag: TagName) => {
		setSelectedTags((current) =>
			current.includes(tag)
				? current.filter((item) => item !== tag)
				: [...current, tag],
		);
	};

	const selectedCount = selectedTags.length;

	return (
		<NavDropdown>
			<NavDropdownTrigger asChild>
				<NavButton
					active={selectedCount > 0}
					aria-label={
						selectedCount > 0
							? `Filter by tags, ${selectedCount} selected`
							: "Filter by tags"
					}
					className="size-8"
				>
					<Tags data-icon="inline-start" />
					<span className="sr-only">Tags</span>
				</NavButton>
			</NavDropdownTrigger>
			<NavDropdownContent
				side="top"
				align="end"
				sideOffset={15}
				className="relative -mr-1.5 w-[280px]"
			>
				<NavDropdownGroup>
					<NavSearch
						value=""
						onChange={() => {}}
						placeholder="Search 23 tags..."
						className="mb-3 max-w-full bg-[#050505]/40 focus-within:bg-[#050505]/50"
					/>
					<ScrollArea className="h-[180px]">
						<div className="mb-13 flex flex-1 flex-wrap gap-1">
							{MOCK_TAGS.map((tag) => {
								const selected = selectedTags.includes(tag);

								return (
									<button
										key={tag}
										type="button"
										aria-pressed={selected}
										onClick={() => handleToggleTag(tag)}
										className={cn(
											badgeVariants({
												variant: selected ? "default" : "secondary",
											}),
											"text-[11px]",
											selected && "font-bold",
										)}
									>
										{tag}
									</button>
								);
							})}
						</div>
					</ScrollArea>
					<div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[80px] bg-linear-to-t from-[#363636] from-55% to-transparent select-none" />
					<div className="absolute inset-x-0 bottom-0 z-20 flex gap-2 px-2.5 pb-2.5">
						<NavButton className="h-8 grow">
							<BrushCleaning />
							Clear All
						</NavButton>
						<NavButton className="h-8 grow">
							<Heart />
							Favorites
						</NavButton>
					</div>
				</NavDropdownGroup>
			</NavDropdownContent>
		</NavDropdown>
	);
}
