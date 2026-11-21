import { atom } from "nanostores";

export const $mediaQuery = atom("");

export const setMediaQuery = (query: string) => {
	$mediaQuery.set(query);
};
