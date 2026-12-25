/**
 * Reading an import file of any kind, and adding what the user picked.
 * One entry point detects the kind:
 * - an array: a Moodmarks export (bookmarks),
 * - `{ type: "moodmark-media" }`: a media export,
 * - `{ type: "moodmark-backup" }`: everything.
 *
 * Imports skip ids already in the library, merge tags into the vocabulary,
 * and count entries they couldn't use.
 */
import {
  getBookmarks,
  importBookmarks,
  parseBookmarkEntries,
  registerTags,
} from "@/lib/bookmarks/storage";
import { canonicalizeTags, dedupeTags } from "@/lib/bookmarks/tags";
import { putMediaBlob } from "@/lib/media/blobs";
import {
  getMediaItems,
  setMediaItemsUnlocked,
  toMediaItem,
} from "@/lib/media/items";
import { getBoards } from "@/lib/canvas/boards";
import { withWriteLock } from "@/lib/write-lock";
import type { Bookmark, MediaItem } from "@/types";
import { base64ToBlob } from "./base64";
import { importCanvases, parseCanvases, type CanvasExport } from "./canvases";
import { BACKUP_EXPORT_TYPE, MEDIA_EXPORT_TYPE } from "./export";

export type ImportKind = "bookmarks" | "media" | "backup";

export type ParsedImport = {
  kind: ImportKind;
  bookmarks: Bookmark[];
  media: MediaItem[];
  /** Base64 bytes of stored media items, by id. */
  files: Record<string, string>;
  tags: string[];
  canvases: CanvasExport[];
  /** Base64 bytes of images on canvas boards, by id. */
  canvasFiles: Record<string, string>;
  /** Entries that couldn't be used and will be skipped. */
  broken: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Clean media items. A stored item whose bytes are missing from `files` is
 * kept as a link when it has one, else counted as broken.
 */
const parseMediaEntries = (value: unknown, files: Record<string, string>) => {
  if (!Array.isArray(value)) return { media: [], broken: 0 };
  const seen = new Set<string>();
  const media: MediaItem[] = [];
  let broken = 0;
  for (const entry of value) {
    const parsed = toMediaItem(entry);
    if (!parsed || seen.has(parsed.id)) {
      broken += 1;
      continue;
    }
    const item =
      parsed.stored && typeof files[parsed.id] !== "string"
        ? { ...parsed, stored: false }
        : parsed;
    if (!item.stored && !item.url && !item.posterUrl && !item.pageUrl) {
      broken += 1;
      continue;
    }
    seen.add(item.id);
    media.push(item);
  }
  return { media, broken };
};

const parseFiles = (value: unknown): Record<string, string> => {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[1].length > 0,
    ),
  );
};

const NO_CANVASES: Pick<ParsedImport, "canvases" | "canvasFiles"> = {
  canvases: [],
  canvasFiles: {},
};

/** Throws when the file is none of the three kinds, or holds nothing usable. */
export const parseImportFile = (value: unknown): ParsedImport => {
  if (Array.isArray(value)) {
    const { bookmarks, broken } = parseBookmarkEntries(value);
    if (bookmarks.length === 0) throw new Error("No valid moodmarks found.");
    return {
      kind: "bookmarks",
      bookmarks,
      media: [],
      files: {},
      tags: [],
      ...NO_CANVASES,
      broken,
    };
  }

  if (!isRecord(value)) throw new Error("Not a Moodmark export.");

  if (value.type === MEDIA_EXPORT_TYPE) {
    const files = parseFiles(value.files);
    const { media, broken } = parseMediaEntries(value.items, files);
    if (media.length === 0) throw new Error("No valid images or videos found.");
    return {
      kind: "media",
      bookmarks: [],
      media,
      files,
      tags: [],
      ...NO_CANVASES,
      broken,
    };
  }

  if (value.type === BACKUP_EXPORT_TYPE) {
    const files = parseFiles(value.files);
    const parsedBookmarks = Array.isArray(value.bookmarks)
      ? parseBookmarkEntries(value.bookmarks)
      : { bookmarks: [], broken: 0 };
    const parsedMedia = parseMediaEntries(value.media, files);
    const tags = Array.isArray(value.tags)
      ? dedupeTags(value.tags.map((tag) => String(tag ?? "")))
      : [];
    const parsedCanvases = parseCanvases(value.canvases);
    if (
      parsedBookmarks.bookmarks.length === 0 &&
      parsedMedia.media.length === 0 &&
      parsedCanvases.canvases.length === 0
    )
      throw new Error("The backup holds no moodmarks, media or canvases.");
    return {
      kind: "backup",
      bookmarks: parsedBookmarks.bookmarks,
      media: parsedMedia.media,
      files,
      tags,
      canvases: parsedCanvases.canvases,
      canvasFiles: parseFiles(value.canvasFiles),
      broken:
        parsedBookmarks.broken + parsedMedia.broken + parsedCanvases.broken,
    };
  }

  throw new Error("Not a Moodmark export.");
};

/**
 * Adds the selected media items not already saved, on top in file order.
 * Bytes are written before the items, and an item whose bytes don't decode
 * becomes a link (or is skipped when it has none).
 */
export const importMedia = async (
  media: readonly MediaItem[],
  files: Record<string, string>,
  selectedIds: ReadonlySet<string>,
) => {
  const existingIds = new Set((await getMediaItems()).map(({ id }) => id));
  const candidates = media.filter(
    ({ id }) => selectedIds.has(id) && !existingIds.has(id),
  );

  const ready: MediaItem[] = [];
  let broken = 0;
  for (const item of candidates) {
    if (!item.stored) {
      ready.push(item);
      continue;
    }
    try {
      await putMediaBlob(item.id, base64ToBlob(files[item.id] ?? ""));
      ready.push(item);
    } catch {
      if (item.url || item.posterUrl || item.pageUrl)
        ready.push({ ...item, stored: false });
      else broken += 1;
    }
  }

  const imported = await withWriteLock(async () => {
    const current = await getMediaItems();
    const currentIds = new Set(current.map(({ id }) => id));
    // Re-checked under the lock: another tab may have saved meanwhile.
    const fresh = ready.filter(({ id }) => !currentIds.has(id));
    if (fresh.length === 0) return 0;
    const tags = await registerTags(fresh.flatMap((item) => item.tags));
    await setMediaItemsUnlocked([
      ...fresh.map((item) => ({
        ...item,
        tags: canonicalizeTags(item.tags, tags),
      })),
      ...current,
    ]);
    return fresh.length;
  });

  return { imported, broken };
};

/** Adds a backup's tag vocabulary to ours. */
export const importTags = (tags: readonly string[]) =>
  tags.length === 0
    ? Promise.resolve()
    : withWriteLock(async () => {
        await registerTags(tags);
      });

export type ImportSelection = {
  bookmarkIds: ReadonlySet<string>;
  mediaIds: ReadonlySet<string>;
  canvasIds: ReadonlySet<string>;
};

export type ImportSummary = {
  bookmarks: number;
  media: number;
  canvases: number;
  duplicates: number;
  broken: number;
};

/** Imports the selection and counts what was added, skipped and broken. */
export const applyImport = async (
  parsed: ParsedImport,
  selection: ImportSelection,
): Promise<ImportSummary> => {
  const [existingBookmarks, existingMedia, existingBoards] = await Promise.all([
    getBookmarks(),
    getMediaItems(),
    getBoards(),
  ]);
  const bookmarkIds = new Set(existingBookmarks.map(({ id }) => id));
  const mediaIds = new Set(existingMedia.map(({ id }) => id));
  const boardIds = new Set(existingBoards.map(({ id }) => id));
  const duplicates =
    parsed.bookmarks.filter(({ id }) => bookmarkIds.has(id)).length +
    parsed.media.filter(({ id }) => mediaIds.has(id)).length +
    parsed.canvases.filter(({ board }) => boardIds.has(board.id)).length;

  const anyTagged = selection.bookmarkIds.size + selection.mediaIds.size > 0;
  if (anyTagged) await importTags(parsed.tags);

  const bookmarks =
    selection.bookmarkIds.size > 0
      ? (await importBookmarks(parsed.bookmarks, selection.bookmarkIds))
          .imported
      : 0;
  const media =
    selection.mediaIds.size > 0
      ? await importMedia(parsed.media, parsed.files, selection.mediaIds)
      : { imported: 0, broken: 0 };
  const canvases =
    selection.canvasIds.size > 0
      ? await importCanvases(
          parsed.canvases,
          parsed.canvasFiles,
          selection.canvasIds,
        )
      : 0;

  return {
    bookmarks,
    media: media.imported,
    canvases,
    duplicates,
    broken: parsed.broken + media.broken,
  };
};

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

const joinWords = (words: (string | false)[]) =>
  [words.slice(0, -1).join(", "), words.at(-1)].filter(Boolean).join(" and ");

/** "Imported 3 moodmarks and 2 images or videos. Skipped 1 duplicate." */
export const describeImport = (summary: ImportSummary) => {
  const added = [
    summary.bookmarks > 0 && plural(summary.bookmarks, "moodmark", "moodmarks"),
    summary.media > 0 &&
      plural(summary.media, "image or video", "images & videos"),
    summary.canvases > 0 && plural(summary.canvases, "canvas", "canvases"),
  ].filter(Boolean);
  const skipped = [
    summary.duplicates > 0 &&
      plural(summary.duplicates, "duplicate", "duplicates"),
    summary.broken > 0 &&
      plural(summary.broken, "broken entry", "broken entries"),
  ].filter(Boolean);

  const first =
    added.length > 0
      ? `Imported ${joinWords(added)}.`
      : "Nothing new imported.";
  return skipped.length > 0
    ? `${first} Skipped ${skipped.join(" and ")}.`
    : first;
};
