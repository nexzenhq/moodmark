/**
 * The media list in `storage.local`. Low level on purpose: the bookmark
 * store imports it to keep media tags in step with tag renames and deletes,
 * so it must not import the bookmark store back. Writers hold the shared
 * write lock (`lib/write-lock.ts`).
 */
import { storage } from "#imports";
import { dedupeTags } from "@/lib/bookmarks/tags";
import type { MediaItem } from "@/types";
import { toText } from "@/lib/utils/to-text";

export const MEDIA_KEY = "moodmark_media";
const MEDIA_ITEM = `local:${MEDIA_KEY}` as const;

const toOptionalString = (value: unknown) => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
};

const toOptionalSize = (value: unknown) => {
  const size = Number(value);
  return Number.isFinite(size) && size > 0 ? Math.round(size) : undefined;
};

/**
 * A clean item from stored or imported data, or `null` when it is unusable:
 * no id, an unknown kind, or nothing to show or open (no URL, poster,
 * page or bytes).
 */
export const toMediaItem = (value: unknown): MediaItem | null => {
  if (value === null || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;

  const id = toText(item.id);
  const kind =
    item.kind === "video" ? "video" : item.kind === "image" ? "image" : null;
  if (!id || !kind) return null;

  const url = typeof item.url === "string" ? item.url.trim() : "";
  const posterUrl = toOptionalString(item.posterUrl);
  const pageUrl = toOptionalString(item.pageUrl);
  const stored = kind === "image" && Boolean(item.stored);
  // A video with no usable link still points at the page it played on.
  if (!url && !posterUrl && !stored && !pageUrl) return null;

  const createdAt = item.createdAt
    ? new Date(item.createdAt as string | number).getTime()
    : Date.now();

  return {
    id,
    kind,
    url,
    pageUrl,
    posterUrl,
    title: typeof item.title === "string" ? item.title.trim() : "",
    tags: Array.isArray(item.tags)
      ? dedupeTags(item.tags.map((tag) => String(tag ?? "")))
      : [],
    favourite: Boolean(item.favourite),
    stored,
    width: toOptionalSize(item.width),
    height: toOptionalSize(item.height),
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
  };
};

export const getMediaItems = async (): Promise<MediaItem[]> => {
  const stored = await storage.getItem<unknown[]>(MEDIA_ITEM);
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((value) => toMediaItem(value) ?? []);
};

/** Caller holds the write lock. */
export const setMediaItemsUnlocked = (items: MediaItem[]) =>
  storage.setItem(MEDIA_ITEM, items);

/**
 * Rewrites every item's tags with `update`, saving only if one changed.
 * Caller holds the write lock.
 */
export const mapMediaTagsUnlocked = async (
  update: (tags: string[]) => string[],
) => {
  const items = await getMediaItems();
  let changed = false;
  const next = items.map((item) => {
    const tags = update(item.tags);
    if (
      tags.length === item.tags.length &&
      tags.every((tag, index) => tag === item.tags[index])
    )
      return item;
    changed = true;
    return { ...item, tags };
  });
  if (changed) await setMediaItemsUnlocked(next);
};
