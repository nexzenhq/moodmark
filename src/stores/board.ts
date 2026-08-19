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
