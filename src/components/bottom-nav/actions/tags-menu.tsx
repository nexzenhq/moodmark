import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { Heart, Tags, BrushCleaning } from "lucide-react";
import {
  NavPopover,
  NavPopoverContent,
  NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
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
import {
  matchesUntaggedSearch,
  UNTAGGED_FILTER,
  UNTAGGED_LABEL,
} from "@/components/moodmarks/filters";

/** The Moodmarks board's tag and favourite filters. */
export function TagsMenu() {
  const selectedTags = useStore($boardSelectedTags);
  const favouriteOnly = useStore($boardFavouriteOnly);

  return (
    <TagFilterMenu
      itemsLabel="moodmarks"
      selectedTags={selectedTags}
      favouriteOnly={favouriteOnly}
      clearIncludesFavourites={CLEAR_ALL_INCLUDES_FAVOURITES}
      onToggleTag={toggleBoardTag}
      onToggleFavouriteOnly={toggleBoardFavouriteOnly}
      onClear={clearBoardFilters}
    />
  );
}

type TagFilterMenuProps = {
  /** What is being filtered, for the favourites button's label. */
  itemsLabel: string;
  selectedTags: string[];
  favouriteOnly: boolean;
  /** Whether Clear All also turns Favourites off. */
  clearIncludesFavourites: boolean;
  onToggleTag: (tag: string) => void;
  onToggleFavouriteOnly: () => void;
  onClear: () => void;
  /** Which side of the button it opens on. */
  side?: "top" | "bottom";
};

/** Tag and favourite filters in a nav popover. Each board passes its stores. */
export function TagFilterMenu({
  itemsLabel,
  selectedTags,
  favouriteOnly,
  clearIncludesFavourites,
  onToggleTag,
  onToggleFavouriteOnly,
  onClear,
  side = "top",
}: TagFilterMenuProps) {
  const [tags, setTags] = useState<string[]>([]);
  const [tagQuery, setTagQuery] = useState("");

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads tags and follows their storage changes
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
  const showUntagged = matchesUntaggedSearch(tagQuery);
  const hasVisibleFilters = showUntagged || visibleTags.length > 0;
  const selectedCount = selectedTags.length;
  const filterActive = selectedCount > 0 || favouriteOnly;
  const canClear =
    selectedCount > 0 || (clearIncludesFavourites && favouriteOnly);
  const untaggedSelected = selectedTags.includes(UNTAGGED_FILTER);

  return (
    <NavPopover>
      <NavPopoverTrigger asChild>
        <NavButton
          active={filterActive}
          aria-label={
            filterActive
              ? `Filter by tags, ${selectedCount} selected${favouriteOnly ? ", favorites on" : ""}`
              : "Filter by tags"
          }
          className="size-8"
        >
          <Tags className="size-4" />
          <span className="sr-only">Tags</span>
        </NavButton>
      </NavPopoverTrigger>
      <NavPopoverContent
        side={side}
        align="end"
        sideOffset={side === "top" ? 15 : 6}
        className="-mr-1.5 w-[280px]"
      >
        <NavSearch
          value={tagQuery}
          onChange={setTagQuery}
          placeholder={`Search ${tags.length} tag${tags.length === 1 ? "" : "s"}...`}
          className="mb-2.5 max-w-full bg-[#050505]/40 focus-within:bg-[#050505]/50"
        />
        <ScrollArea className="h-[180px]">
          <div className="mt-0.5 mb-16 flex flex-1 flex-wrap gap-1">
            {!hasVisibleFilters ? (
              <p className="w-full py-6 text-center text-xs text-[#D1CFC0]/55">
                {tags.length === 0 ? "No tags yet." : "No tags found."}
              </p>
            ) : (
              <>
                {showUntagged && (
                  <button
                    type="button"
                    aria-pressed={untaggedSelected}
                    onClick={() => onToggleTag(UNTAGGED_FILTER)}
                    className={cn(
                      badgeVariants({
                        variant: untaggedSelected ? "default" : "outline",
                      }),
                      "text-[11px] italic",
                      untaggedSelected && "font-bold not-italic",
                    )}
                  >
                    {UNTAGGED_LABEL}
                  </button>
                )}
                {visibleTags.map((tag) => {
                  const selected = selectedTags.includes(tag);

                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleTag(tag)}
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
              </>
            )}
          </div>
        </ScrollArea>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[80px] rounded-[11px] bg-linear-to-t from-[#363636] from-55% to-transparent select-none" />
        <div className="absolute inset-x-0 bottom-0 z-20 flex gap-2 px-2.5 pb-2.5">
          <NavButton
            className="h-8 grow"
            disabled={!canClear}
            onClick={onClear}
          >
            <BrushCleaning />
            Clear All
          </NavButton>
          <NavButton
            className="h-8 grow"
            active={favouriteOnly}
            aria-label={
              favouriteOnly ? `Show all ${itemsLabel}` : "Show favorites only"
            }
            onClick={onToggleFavouriteOnly}
          >
            <Heart className={cn(favouriteOnly && "fill-current")} />
            Favorites
          </NavButton>
        </div>
      </NavPopoverContent>
    </NavPopover>
  );
}
