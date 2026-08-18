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

export const setBoardQuery = (query: string) => {
	$boardQuery.set(query);
};
export const setBoardLayout = (layout: BoardLayout) => {
	$boardLayout.set(layout);
};


// dummy legacy temp code
export const BOARD_VIEWS = ["grid", "list"] as const;
export type BoardView = (typeof BOARD_VIEWS)[number];

export const $selectionMode = atom(false);
export const $boardView = atom<BoardView>("grid");
export const $boardFavouriteOnly = atom(false);

export const setSelectionMode = (mode: boolean) => {
	$selectionMode.set(mode);
};

export const setBoardView = (view: BoardView) => {
	$boardView.set(view);
};

export const toggleBoardFavouriteOnly = () => {
	$boardFavouriteOnly.set(!$boardFavouriteOnly.get());
};

