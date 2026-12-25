import { matchesSelectedTags } from "@/components/moodmarks/filters";
import type { MediaItem } from "@/types";

/** Host name of a URL, or "" when it has none (data:, empty). */
export const hostOf = (url?: string) => {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** The name a card shows: its title, else where it came from. */
export const mediaLabel = (item: MediaItem) =>
  item.title ||
  hostOf(item.pageUrl) ||
  hostOf(item.url) ||
  (item.kind === "video" ? "Saved video" : "Pasted image");

export const matchesMediaFilters = (
  item: MediaItem,
  query: string,
  selectedTags: string[] = [],
  favouriteOnly = false,
) => {
  if (favouriteOnly && !item.favourite) return false;
  if (!matchesSelectedTags(item, selectedTags)) return false;

  const needle = query.trim().toLowerCase();
  if (!needle) return true;

  return (
    item.title.toLowerCase().includes(needle) ||
    item.url.toLowerCase().includes(needle) ||
    (item.pageUrl ?? "").toLowerCase().includes(needle) ||
    item.tags.some((tag) => tag.toLowerCase().includes(needle))
  );
};
