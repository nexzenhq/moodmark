import type { Bookmark } from "@/types";

export const matchesBoardFilters = (bookmark: Bookmark, query: string) => {
	const needle = query.trim().toLowerCase();
	if (!needle) return true;

	return (
		bookmark.title.toLowerCase().includes(needle) ||
		bookmark.url.toLowerCase().includes(needle) ||
		bookmark.description.toLowerCase().includes(needle) ||
		bookmark.tags.some((tag) => tag.toLowerCase().includes(needle))
	);
};
