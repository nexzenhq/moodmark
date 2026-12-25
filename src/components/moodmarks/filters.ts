import { hasTag } from "@/lib/bookmarks/tags";
import type { Bookmark } from "@/types";

export const UNTAGGED_FILTER = "__moodmark_untagged__";
export const UNTAGGED_LABEL = "No tags";

export const isUntaggedFilter = (tag: string) => tag === UNTAGGED_FILTER;

export const keepKnownTagFilters = (
  selected: string[],
  availableTags: string[],
) => {
  return selected.filter(
    (tag) => isUntaggedFilter(tag) || hasTag(availableTags, tag),
  );
};

export const matchesUntaggedSearch = (query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    UNTAGGED_LABEL.toLowerCase().includes(needle) || "untagged".includes(needle)
  );
};

/** Any selected tag matches; "No tags" matches untagged items. */
export const matchesSelectedTags = (
  item: { tags: string[] },
  selectedTags: string[],
) => {
  if (selectedTags.length === 0) return true;

  const includeUntagged = selectedTags.some(isUntaggedFilter);
  if (includeUntagged && item.tags.length === 0) return true;

  return selectedTags.some(
    (tag) => !isUntaggedFilter(tag) && hasTag(item.tags, tag),
  );
};

export const matchesBoardFilters = (
  bookmark: Bookmark,
  query: string,
  selectedTags: string[] = [],
  favouriteOnly = false,
) => {
  if (favouriteOnly && !bookmark.favourite) return false;
  if (!matchesSelectedTags(bookmark, selectedTags)) return false;

  const needle = query.trim().toLowerCase();
  if (!needle) return true;

  return (
    bookmark.title.toLowerCase().includes(needle) ||
    bookmark.url.toLowerCase().includes(needle) ||
    bookmark.description.toLowerCase().includes(needle) ||
    bookmark.tags.some((tag) => tag.toLowerCase().includes(needle))
  );
};

/** Number of bookmarks carrying each tag, keyed by tag name. */
export const countByTag = (tags: string[], bookmarks: Bookmark[]) => {
  const counts: Record<string, number> = Object.fromEntries(
    tags.map((tag) => [tag, 0]),
  );
  for (const bookmark of bookmarks) {
    for (const tag of new Set(bookmark.tags)) {
      const current = counts[tag];
      if (current !== undefined) counts[tag] = current + 1;
    }
  }
  return counts;
};
