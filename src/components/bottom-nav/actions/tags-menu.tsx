import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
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
import { getTags } from "@/lib/bookmarks/storage";
import {
	$boardFavouriteOnly,
	$boardSelectedTags,
	CLEAR_ALL_INCLUDES_FAVOURITES,
	clearBoardFilters,
	toggleBoardFavouriteOnly,
	toggleBoardTag,
} from "@/stores/board";

export function TagsMenu() {
	const selectedTags = useStore($boardSelectedTags);
	const favouriteOnly = useStore($boardFavouriteOnly);
	const [tags, setTags] = useState<string[]>([]);
	const [tagQuery, setTagQuery] = useState("");

	useEffect(() => {
		const refresh = async () => {
			setTags(await getTags());
		};

		void refresh();

		const handleStorageChange = (
			changes: { [key: string]: Browser.storage.StorageChange },
			area: string,
		) => {
			if (area !== "local") return;
			if (changes.moodmark_tags) void refresh();
		};

		browser.storage.onChanged.addListener(handleStorageChange);
		return () => browser.storage.onChanged.removeListener(handleStorageChange);
	}, []);

	const needle = tagQuery.trim().toLowerCase();
	const visibleTags = needle
		? tags.filter((tag) => tag.toLowerCase().includes(needle))
		: tags;
	const selectedCount = selectedTags.length;
	const filterActive = selectedCount > 0 || favouriteOnly;
	const canClear =
		selectedCount > 0 || (CLEAR_ALL_INCLUDES_FAVOURITES && favouriteOnly);

	return (
		<NavDropdown>
			<NavDropdownTrigger asChild>
				<NavButton
					active={filterActive}
					aria-label={
						filterActive
							? `Filter by tags, ${selectedCount} selected${favouriteOnly ? ", favorites on" : ""}`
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
						value={tagQuery}
						onChange={setTagQuery}
						placeholder={`Search ${tags.length} tag${tags.length === 1 ? "" : "s"}...`}
						className="mb-2.5 max-w-full bg-[#050505]/40 focus-within:bg-[#050505]/50"
					/>
					<ScrollArea className="h-[180px]">
						<div className="mt-0.5 mb-16 flex flex-1 flex-wrap gap-1">
							{visibleTags.length === 0 ? (
								<p className="w-full py-6 text-center text-xs text-[#D1CFC0]/55">
									{tags.length === 0 ? "No tags yet." : "No tags found."}
								</p>
							) : (
								visibleTags.map((tag) => {
									const selected = selectedTags.includes(tag);

									return (
										<button
											key={tag}
											type="button"
											aria-pressed={selected}
											onPointerDown={(event) => event.preventDefault()}
											onClick={() => toggleBoardTag(tag)}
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
								})
							)}
						</div>
					</ScrollArea>
					<div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[80px] bg-linear-to-t from-[#363636] from-55% to-transparent select-none" />
					<div className="absolute inset-x-0 bottom-0 z-20 flex gap-2 px-2.5 pb-2.5">
						<NavButton
							className="h-8 grow"
							disabled={!canClear}
							onPointerDown={(event) => event.preventDefault()}
							onClick={clearBoardFilters}
						>
							<BrushCleaning />
							Clear All
						</NavButton>
						<NavButton
							className="h-8 grow"
							active={favouriteOnly}
							aria-label={
								favouriteOnly ? "Show all moodmarks" : "Show favorites only"
							}
							onPointerDown={(event) => event.preventDefault()}
							onClick={toggleBoardFavouriteOnly}
						>
							<Heart className={cn(favouriteOnly && "fill-current")} />
							Favorites
						</NavButton>
					</div>
				</NavDropdownGroup>
			</NavDropdownContent>
		</NavDropdown>
	);
}
