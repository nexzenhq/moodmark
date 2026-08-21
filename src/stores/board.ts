import { atom } from "nanostores";

export const BOARD_LAYOUTS = [
	"2grid",
	"moodmark-cs-threeColumn",
	"moodmark-cs-long",
	"moodmark-cs-fullscreen",
	"moodmark-cs-mobile",
] as const;
export type BoardLayout = (typeof BOARD_LAYOUTS)[number];

export const $boardQuery = atom("");
export const $boardLayout = atom<BoardLayout>("2grid");
export const $boardSelectedTags = atom<string[]>([]);
export const $boardFavouriteOnly = atom(false);

/** Set false to leave Favourites on when Clear All runs. */
export const CLEAR_ALL_INCLUDES_FAVOURITES = true;

export const setBoardQuery = (query: string) => {
	$boardQuery.set(query);
};
export const setBoardLayout = (layout: BoardLayout) => {
	$boardLayout.set(layout);
};
export const toggleBoardTag = (tag: string) => {
	const current = $boardSelectedTags.get();
	$boardSelectedTags.set(
		current.includes(tag)
			? current.filter((item) => item !== tag)
			: [...current, tag],
	);
};
export const setBoardFavouriteOnly = (favouriteOnly: boolean) => {
	$boardFavouriteOnly.set(favouriteOnly);
};
export const toggleBoardFavouriteOnly = () => {
	$boardFavouriteOnly.set(!$boardFavouriteOnly.get());
};
export const clearBoardFilters = () => {
	$boardSelectedTags.set([]);
	if (CLEAR_ALL_INCLUDES_FAVOURITES) $boardFavouriteOnly.set(false);
};
export const pruneBoardSelectedTags = (available: string[]) => {
	const current = $boardSelectedTags.get();
	const allowed = new Set(available);
	const next = current.filter((tag) => allowed.has(tag));
	if (next.length !== current.length) $boardSelectedTags.set(next);
};
