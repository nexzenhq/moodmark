import { storage } from "#imports";
import type { Bookmark } from "@/types";
import { DEFAULT_TAGS } from "@/lib/data/baseData";

const BOOKMARKS_KEY = "moodmark_bookmarks";
const TAGS_KEY = "moodmark_tags";
const BOOKMARKS_ITEM = `local:${BOOKMARKS_KEY}` as const;
const TAGS_ITEM = `local:${TAGS_KEY}` as const;

export const getBookmarks = async (): Promise<Bookmark[]> => {
	const raw = (await storage.getItem<Bookmark[]>(BOOKMARKS_ITEM)) || [];
	return raw.map((b) => ({
		...b,
		favourite: b.favourite ?? false,
		favicon: b.favicon ?? "",
	}));
};

export const addBookmark = async (b: Bookmark): Promise<void> => {
	const bookmarks = await getBookmarks();
	bookmarks.unshift({ ...b, favourite: b.favourite ?? false });
	await storage.setItem(BOOKMARKS_ITEM, bookmarks);

	const tags = await getTags();
	let changed = false;
	for (const tag of b.tags) {
		if (!tags.includes(tag)) {
			tags.push(tag);
			changed = true;
		}
	}
	if (changed) await storage.setItem(TAGS_ITEM, tags);
};

export const removeBookmarks = async (ids: string[]): Promise<void> => {
	if (ids.length === 0) return;
	const idSet = new Set(ids);
	const bookmarks = await getBookmarks();
	await storage.setItem(
		BOOKMARKS_ITEM,
		bookmarks.filter((bookmark) => !idSet.has(bookmark.id)),
	);
};

export const removeBookmark = async (id: string): Promise<void> => {
	await removeBookmarks([id]);
};

export const restoreBookmarks = async (
	deleted: Bookmark[],
	previousOrder?: string[],
): Promise<void> => {
	if (deleted.length === 0) return;

	const current = await getBookmarks();
	const byId = new Map(current.map((bookmark) => [bookmark.id, bookmark]));
	for (const bookmark of deleted) {
		if (!byId.has(bookmark.id)) byId.set(bookmark.id, bookmark);
	}

	const next: Bookmark[] = [];
	const seen = new Set<string>();
	const order = previousOrder ?? deleted.map((bookmark) => bookmark.id);
	for (const id of order) {
		const bookmark = byId.get(id);
		if (!bookmark || seen.has(id)) continue;
		next.push(bookmark);
		seen.add(id);
	}
	for (const bookmark of byId.values()) {
		if (seen.has(bookmark.id)) continue;
		next.push(bookmark);
	}

	await storage.setItem(BOOKMARKS_ITEM, next);

	const tags = await getTags();
	let tagsChanged = false;
	for (const bookmark of deleted) {
		for (const tag of bookmark.tags) {
			if (!tags.includes(tag)) {
				tags.push(tag);
				tagsChanged = true;
			}
		}
	}
	if (tagsChanged) await storage.setItem(TAGS_ITEM, tags);
};

export const updateBookmark = async (
	id: string,
	update: Partial<Bookmark>,
): Promise<void> => {
	const bookmarks = await getBookmarks();
	const current = bookmarks.find((b) => b.id === id);
	if (!current) return;

	const next: Bookmark = {
		...current,
		...update,
		favourite: update.favourite ?? current.favourite ?? false,
	};
	await storage.setItem(
		BOOKMARKS_ITEM,
		bookmarks.map((b) => (b.id === id ? next : b)),
	);

	const tags = await getTags();
	let changed = false;
	for (const tag of next.tags) {
		if (!tags.includes(tag)) {
			tags.push(tag);
			changed = true;
		}
	}
	if (changed) await storage.setItem(TAGS_ITEM, tags);
};

export const getTags = async (): Promise<string[]> => {
	const storedTags = await storage.getItem<string[]>(TAGS_ITEM);
	if (storedTags === null || storedTags === undefined) {
		await storage.setItem(TAGS_ITEM, DEFAULT_TAGS);
		return DEFAULT_TAGS;
	}
	return storedTags;
};

export const addTag = async (tag: string): Promise<void> => {
	const tags = await getTags();
	if (!tags.includes(tag)) tags.push(tag);
	await storage.setItem(TAGS_ITEM, tags);
};

export const removeTag = async (tag: string): Promise<void> => {
	const tags = await getTags();
	await storage.setItem(
		TAGS_ITEM,
		tags.filter((t) => t !== tag),
	);

	const bookmarks = await getBookmarks();
	let bookmarksChanged = false;
	for (const bookmark of bookmarks) {
		if (bookmark.tags.includes(tag)) {
			bookmark.tags = bookmark.tags.filter((t) => t !== tag);
			bookmarksChanged = true;
		}
	}

	if (bookmarksChanged) await storage.setItem(BOOKMARKS_ITEM, bookmarks);
};

const replaceTagName = (list: string[], from: string, to: string) => {
	const next: string[] = [];
	for (const tag of list) {
		const value = tag === from ? to : tag;
		if (!next.includes(value)) next.push(value);
	}
	return next;
};

export const renameTag = async (from: string, to: string): Promise<void> => {
	const next = to.trim();
	if (!from || !next || from === next) return;

	const tags = await getTags();
	if (!tags.includes(from)) return;

	await storage.setItem(TAGS_ITEM, replaceTagName(tags, from, next));

	const bookmarks = await getBookmarks();
	let bookmarksChanged = false;
	for (const bookmark of bookmarks) {
		if (!bookmark.tags.includes(from)) continue;
		bookmark.tags = replaceTagName(bookmark.tags, from, next);
		bookmarksChanged = true;
	}

	if (bookmarksChanged) await storage.setItem(BOOKMARKS_ITEM, bookmarks);
};

export const clearAllData = async (): Promise<void> => {
	await storage.setItem(BOOKMARKS_ITEM, []);
	await storage.setItem(TAGS_ITEM, []);
};

export const resetBookmarks = async (): Promise<void> => {
	await storage.setItem(BOOKMARKS_ITEM, []);
};

export const resetTagsToDefault = async (): Promise<void> => {
	await storage.setItem(TAGS_ITEM, getDefaultTags());

	const bookmarks = await getBookmarks();
	let bookmarksChanged = false;
	const next = bookmarks.map((bookmark) => {
		const tags = bookmark.tags.filter(isDefaultTag);
		if (tags.length === bookmark.tags.length) return bookmark;
		bookmarksChanged = true;
		return { ...bookmark, tags };
	});

	if (bookmarksChanged) await storage.setItem(BOOKMARKS_ITEM, next);
};

export const downloadBookmarksJson = (bookmarks: Bookmark[]): void => {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, "0");
	const date = String(now.getDate()).padStart(2, "0");
	const filename = `moodmark_${year}_${month}_${date}_bookmarks_count_${bookmarks.length}.json`;

	const blob = new Blob([JSON.stringify(bookmarks, null, 2)], {
		type: "application/json",
	});
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = filename;
	anchor.click();
	URL.revokeObjectURL(url);
};

export const isDefaultTag = (tag: string): boolean =>
	DEFAULT_TAGS.includes(tag);

export const getDefaultTags = (): string[] => [...DEFAULT_TAGS];

export const parseBookmarks = (value: unknown): Bookmark[] => {
	if (!Array.isArray(value)) throw new Error("Invalid bookmark file");

	const sanitized: Bookmark[] = value
		.filter(
			(item): item is Record<string, unknown> =>
				item !== null && typeof item === "object",
		)
		.map((item) => ({
			id: String(item.id ?? "").trim(),
			url: String(item.url ?? "").trim(),
			title: String(item.title ?? "").trim(),
			description: String(item.description ?? "").trim(),
			ogImage: String(item.ogImage ?? "").trim(),
			favicon: String(item.favicon ?? "").trim(),
			tags: Array.isArray(item.tags)
				? item.tags.map((tag) => String(tag ?? "").trim()).filter(Boolean)
				: [],
			favourite: Boolean(item.favourite),
			createdAt: item.createdAt
				? new Date(item.createdAt as string | number).getTime()
				: Date.now(),
		}))
		.filter((bookmark) => bookmark.id && bookmark.url);

	if (sanitized.length === 0) throw new Error("No valid bookmarks found");
	return sanitized;
};

export const importBookmarks = async (
	value: unknown,
	selectedIds?: ReadonlySet<string>,
): Promise<{ imported: number }> => {
	const sanitized = parseBookmarks(value);

	const existing = await getBookmarks();
	const existingIds = new Set(existing.map(({ id }) => id));
	const newBookmarks = sanitized.filter(
		({ id }) => !existingIds.has(id) && (!selectedIds || selectedIds.has(id)),
	);

	for (const bookmark of newBookmarks) {
		await addBookmark(bookmark);
	}

	return { imported: newBookmarks.length };
};
