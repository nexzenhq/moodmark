import { storage } from "#imports";

export type Bookmark = {
	id: string; // uuid or url hash
	url: string;
	title: string;
	description: string;
	tags: string[];
	ogImage: string;
	createdAt: number;
	favourite: boolean;
};

const BOOKMARKS_KEY = "moodmark_bookmarks";
const TAGS_KEY = "moodmark_tags";
const BOOKMARKS_ITEM = `local:${BOOKMARKS_KEY}` as const;
const TAGS_ITEM = `local:${TAGS_KEY}` as const;

const DEFAULT_TAGS = [
	"dark",
	"light",
	"dashboard",
	"3d",
	"blog",
	"porfolio",
];

export const getBookmarks = async (): Promise<Bookmark[]> => {
	const raw = (await storage.getItem<Bookmark[]>(BOOKMARKS_ITEM)) || [];
	return raw.map((b) => ({ ...b, favourite: b.favourite ?? false }));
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

export const removeBookmark = async (id: string): Promise<void> => {
	const bookmarks = await getBookmarks();
	await storage.setItem(
		BOOKMARKS_ITEM,
		bookmarks.filter((b) => b.id !== id),
	);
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

export const clearAllData = async (): Promise<void> => {
	await storage.setItem(BOOKMARKS_ITEM, []);
	await storage.setItem(TAGS_ITEM, []);
};

export const resetTagsToDefault = async (): Promise<void> => await storage.setItem(TAGS_ITEM, DEFAULT_TAGS);

export const isDefaultTag = (tag: string): boolean => DEFAULT_TAGS.includes(tag);

export const getDefaultTags = (): string[] => [...DEFAULT_TAGS];
