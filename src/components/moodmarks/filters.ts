import type { Bookmark } from "@/types";

export const matchesBoardFilters = (
	bookmark: Bookmark,
	query: string,
	selectedTags: string[] = [],
	favouriteOnly = false,
) => {
	if (favouriteOnly && !bookmark.favourite) return false;
	if (
		selectedTags.length > 0 &&
		!selectedTags.every((tag) => bookmark.tags.includes(tag))
	) {
		return false;
	}

	const needle = query.trim().toLowerCase();
	if (!needle) return true;

	return (
		bookmark.title.toLowerCase().includes(needle) ||
		bookmark.url.toLowerCase().includes(needle) ||
		bookmark.description.toLowerCase().includes(needle) ||
		bookmark.tags.some((tag) => tag.toLowerCase().includes(needle))
	);
};
