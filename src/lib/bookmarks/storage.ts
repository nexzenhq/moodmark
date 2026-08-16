import { storage } from "#imports";

export type Bookmark = {
	id: string;
	url: string;
	title: string;
	description: string;
	tags: string[];
	ogImage: string;
	createdAt: number;
	favourite: boolean;
};

const DEFAULT_TAGS = [
	"dark",
	"light",
	"dashboard",
	"3d",
	"blog",
	"porfolio",
];

const bookmarksItem = storage.defineItem<Bookmark[]>(
	"local:moodmark_bookmarks",
	{
		fallback: [],
	},
);

const tagsItem = storage.defineItem<string[]>("local:moodmark_tags", {
	fallback: DEFAULT_TAGS,
});

export const getBookmarks = async (): Promise<Bookmark[]> => {
	const raw = await bookmarksItem.getValue();
	return raw.map((b) => ({ ...b, favourite: b.favourite ?? false }));
};

export const addBookmark = async (bookmark: Bookmark): Promise<void> => {
	const bookmarks = await getBookmarks();
	await bookmarksItem.setValue([
		{ ...bookmark, favourite: bookmark.favourite ?? false },
		...bookmarks,
	]);
	await syncTags(bookmark.tags);
};

export const removeBookmark = async (id: string): Promise<void> => {
	const bookmarks = await getBookmarks();
	await bookmarksItem.setValue(bookmarks.filter((b) => b.id !== id));
};

export const updateBookmark = async (
	id: string,
	patch: Partial<Bookmark>,
): Promise<void> => {
	const bookmarks = await getBookmarks();
	const current = bookmarks.find((b) => b.id === id);
	if (!current) return;

	const updated: Bookmark = {
		...current,
		...patch,
		favourite: patch.favourite ?? current.favourite ?? false,
	};
	await bookmarksItem.setValue(
		bookmarks.map((b) => (b.id === id ? updated : b)),
	);
	await syncTags(updated.tags);
};

export const getTags = (): Promise<string[]> => tagsItem.getValue();

export const addTag = async (tag: string): Promise<void> => {
	const tags = await getTags();
	if (tags.includes(tag)) return;
	await tagsItem.setValue([...tags, tag]);
};

export const removeTag = async (tag: string): Promise<void> => {
	const tags = await getTags();
	await tagsItem.setValue(tags.filter((t) => t !== tag));

	const bookmarks = await getBookmarks();
	await bookmarksItem.setValue(
		bookmarks.map((b) => ({
			...b,
			tags: b.tags.filter((t) => t !== tag),
		})),
	);
};

export const clearAllData = async (): Promise<void> => {
	await bookmarksItem.setValue([]);
	await tagsItem.setValue([]);
};

export const resetTagsToDefault = (): Promise<void> =>
	tagsItem.setValue(DEFAULT_TAGS);

export const isDefaultTag = (tag: string): boolean =>
	DEFAULT_TAGS.includes(tag);

export const getDefaultTags = (): string[] => [...DEFAULT_TAGS];

export const watchBookmarks = (callback: (bookmarks: Bookmark[]) => void) =>
	bookmarksItem.watch((value) => callback(value ?? []));

export const watchTags = (callback: (tags: string[]) => void) =>
	tagsItem.watch((value) => callback(value ?? DEFAULT_TAGS));

const syncTags = async (incoming: string[]): Promise<void> => {
	const tags = await getTags();
	const missing = incoming.filter((tag) => !tags.includes(tag));
	if (missing.length === 0) return;
	await tagsItem.setValue([...tags, ...missing]);
};
