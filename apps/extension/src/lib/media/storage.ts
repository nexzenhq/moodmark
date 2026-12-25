import { registerTags } from "@/lib/bookmarks/storage";
import { canonicalizeTags } from "@/lib/bookmarks/tags";
import { withWriteLock } from "@/lib/write-lock";
import type { MediaItem } from "@/types";
import { clearMediaBlobs, putMediaBlob } from "./blobs";
import { getMediaItems, setMediaItemsUnlocked } from "./items";

export { getMediaItems, MEDIA_KEY } from "./items";

export const createMediaId = () => crypto.randomUUID();

/**
 * Adds an item to the top of the board. With `blob`, the bytes are written
 * first, so the board never shows a stored item without its bytes.
 */
export const addMediaItem = async (item: MediaItem, blob?: Blob) => {
  if (blob) await putMediaBlob(item.id, blob);
  await withWriteLock(async () => {
    const tags = await registerTags(item.tags);
    const items = await getMediaItems();
    await setMediaItemsUnlocked([
      {
        ...item,
        stored: Boolean(blob),
        tags: canonicalizeTags(item.tags, tags),
      },
      ...items.filter(({ id }) => id !== item.id),
    ]);
  });
};

export const updateMediaItem = (
  id: string,
  update: Partial<
    Pick<
      MediaItem,
      "title" | "tags" | "favourite" | "width" | "height" | "url" | "pageUrl"
    >
  >,
): Promise<void> =>
  withWriteLock(async () => {
    const items = await getMediaItems();
    const current = items.find((item) => item.id === id);
    if (!current) return;

    const merged = { ...current, ...update };
    const tags = update.tags ? await registerTags(update.tags) : [];
    const next: MediaItem = update.tags
      ? { ...merged, tags: canonicalizeTags(merged.tags, tags) }
      : merged;
    await setMediaItemsUnlocked(
      items.map((item) => (item.id === id ? next : item)),
    );
  });

/**
 * Removes items from the board and returns them with the previous order, so
 * the delete can be undone. Stored bytes stay until `deleteMediaBlobs`.
 */
export const removeMediaItems = (ids: readonly string[]) =>
  withWriteLock(async () => {
    const idSet = new Set(ids);
    const items = await getMediaItems();
    const removed = items.filter((item) => idSet.has(item.id));
    if (removed.length > 0)
      await setMediaItemsUnlocked(items.filter((item) => !idSet.has(item.id)));
    return { removed, previousOrder: items.map((item) => item.id) };
  });

/** Puts deleted items back where they were. */
export const restoreMediaItems = (
  deleted: readonly MediaItem[],
  previousOrder: readonly string[],
): Promise<void> =>
  withWriteLock(async () => {
    if (deleted.length === 0) return;

    const current = await getMediaItems();
    const byId = new Map(current.map((item) => [item.id, item]));
    for (const item of deleted) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }

    const next: MediaItem[] = [];
    for (const id of previousOrder) {
      const item = byId.get(id);
      if (!item) continue;
      next.push(item);
      byId.delete(id);
    }
    // Items saved since the delete go on top, as they would have.
    await setMediaItemsUnlocked([...byId.values(), ...next]);
    await registerTags(deleted.flatMap((item) => item.tags));
  });

/** Deletes every media item and its stored bytes. */
export const clearMedia = (): Promise<void> =>
  withWriteLock(async () => {
    await setMediaItemsUnlocked([]);
    await clearMediaBlobs();
  });
