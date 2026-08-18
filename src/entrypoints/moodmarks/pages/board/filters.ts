import type { DummyMark } from "./fixtures";

export const matchesBoardFilters = (
	mark: DummyMark,
	query: string,
	favouriteOnly: boolean,
) => {
	if (favouriteOnly && !mark.favourite) return false;

	const needle = query.trim().toLowerCase();
	if (!needle) return true;

	return (
		mark.title.toLowerCase().includes(needle) ||
		mark.url.toLowerCase().includes(needle) ||
		mark.tags.some((tag) => tag.toLowerCase().includes(needle))
	);
};
