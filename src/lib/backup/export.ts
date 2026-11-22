/**
 * Export files.
 *
 * - Moodmarks: the plain bookmark array, unchanged (`downloadBookmarksJson`).
 * - Media: `{ type: "moodmark-media", version: 1, items, files }`.
 * - Everything: `{ type: "moodmark-backup", version: 1, bookmarks, media,
 *   tags, files }`.
 *
 * `files` maps a stored item's id to its bytes in base64. The JSON is built
 * from parts, one per file, so no single string holds every image.
 */
import { getBookmarks, getTags } from "@/lib/bookmarks/storage";
import { downloadJson, fileDateStamp } from "@/lib/download";
import { getMediaBlob, getMediaBlobSizes } from "@/lib/media/blobs";
import { getMediaItems } from "@/lib/media/storage";
import type { MediaItem } from "@/types";
import { base64Length, blobToBase64 } from "./base64";

export const MEDIA_EXPORT_TYPE = "moodmark-media";
export const BACKUP_EXPORT_TYPE = "moodmark-backup";
export const EXPORT_VERSION = 1;

const storedIds = (items: readonly MediaItem[]) =>
	items.filter((item) => item.stored).map((item) => item.id);

/** `"files":{...}` as parts. Items whose bytes are gone export as links. */
const filesParts = async (items: readonly MediaItem[]) => {
	const parts: string[] = [];
	for (const id of storedIds(items)) {
		const blob = await getMediaBlob(id);
		if (!blob) continue;
		const prefix = parts.length === 0 ? "" : ",";
		parts.push(`${prefix}${JSON.stringify(id)}:"${await blobToBase64(blob)}"`);
	}
	return ['"files":{', ...parts, "}"];
};

/** `"key":value,` for each field, pretty enough to read. */
const fieldParts = (fields: Record<string, unknown>) =>
	Object.entries(fields).map(
		([key, value]) =>
			`${JSON.stringify(key)}:${JSON.stringify(value, null, 2)},`,
	);

/** Downloads every media item, or only the given ids. Returns the count. */
export const downloadMediaExport = async (ids?: readonly string[]) => {
	const all = await getMediaItems();
	const wanted = ids && new Set(ids);
	const items = wanted ? all.filter((item) => wanted.has(item.id)) : all;
	if (items.length === 0) return 0;
	downloadJson(`moodmark_${fileDateStamp()}_media_count_${items.length}.json`, [
		"{",
		...fieldParts({
			type: MEDIA_EXPORT_TYPE,
			version: EXPORT_VERSION,
			items,
		}),
		...(await filesParts(items)),
		"}",
	]);
	return items.length;
};

export const downloadBackupExport = async () => {
	const [bookmarks, media, tags] = await Promise.all([
		getBookmarks(),
		getMediaItems(),
		getTags(),
	]);
	downloadJson(`moodmark_${fileDateStamp()}_backup.json`, [
		"{",
		...fieldParts({
			type: BACKUP_EXPORT_TYPE,
			version: EXPORT_VERSION,
			bookmarks,
			media,
			tags,
		}),
		...(await filesParts(media)),
		"}",
	]);
	return { bookmarks: bookmarks.length, media: media.length };
};

/** Rough file sizes of the media and everything exports, in bytes. */
export const estimateExportSizes = async () => {
	const [bookmarks, media, tags] = await Promise.all([
		getBookmarks(),
		getMediaItems(),
		getTags(),
	]);
	const storedBytes = await getMediaBlobSizes(storedIds(media));
	const files = base64Length(storedBytes);
	const mediaJson = JSON.stringify(media, null, 2).length;
	return {
		media: mediaJson + files,
		backup:
			mediaJson +
			files +
			JSON.stringify(bookmarks, null, 2).length +
			JSON.stringify(tags).length,
	};
};
