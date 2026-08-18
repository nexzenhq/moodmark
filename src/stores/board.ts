import { atom } from "nanostores";

export const BOARD_VIEWS = ["grid", "list"] as const;
export type BoardView = (typeof BOARD_VIEWS)[number];

export const $selectionMode = atom(false);
export const $boardQuery = atom("");
export const $boardView = atom<BoardView>("grid");
export const $boardFavouriteOnly = atom(false);

export const setSelectionMode = (mode: boolean) => {
	$selectionMode.set(mode);
};

export const setBoardQuery = (query: string) => {
	$boardQuery.set(query);
};

export const setBoardView = (view: BoardView) => {
	$boardView.set(view);
};

export const toggleBoardFavouriteOnly = () => {
	$boardFavouriteOnly.set(!$boardFavouriteOnly.get());
};

