import { hostOf } from "@/components/media/filters";
import type { Bookmark, MediaItem } from "@/types";

export type TrayTab = "site" | "media";

/** A tray row: a moodmark or media item that can go on the canvas. */
export type TrayEntry = {
  kind: TrayTab;
  id: string;
  title: string;
  subtitle: string;
  tags: string[];
  favourite: boolean;
  bookmark?: Bookmark;
  media?: MediaItem;
};

export const toSiteEntry = (bookmark: Bookmark): TrayEntry => ({
  kind: "site",
  id: bookmark.id,
  title: bookmark.title || hostOf(bookmark.url) || bookmark.url,
  subtitle: hostOf(bookmark.url) || bookmark.url,
  tags: bookmark.tags,
  favourite: bookmark.favourite,
  bookmark,
});

export const toMediaEntry = (media: MediaItem): TrayEntry => {
  const host = hostOf(media.pageUrl) || hostOf(media.url);
  return {
    kind: "media",
    id: media.id,
    title: media.title || host || (media.kind === "video" ? "Video" : "Image"),
    subtitle: host || "Kept copy",
    tags: media.tags,
    favourite: media.favourite,
    media,
  };
};

/** Every word of the search is somewhere in the entry, tags included. */
export const matchesTraySearch = (entry: TrayEntry, query: string) => {
  const text =
    `${entry.title} ${entry.subtitle} ${entry.tags.join(" ")}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};
