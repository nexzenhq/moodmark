import { atom } from "nanostores";
import {
	isPage,
	pageItem,
	persistPage,
	readCachedPage,
	type Page,
} from "@/lib/page";

export type { Page };

/**
 * Active moodmarks view. In-memory for the tab; WXT storage is the bus
 * that the popup uses to force board/explore when opening this page.
 */
export const $page = atom<Page>(readCachedPage());

export const setPage = (page: Page) => {
	if (page === $page.get()) return;
	persistPage(page);
	$page.set(page);
	void pageItem.setValue(page);
};

const applyFromStorage = (value: unknown) => {
	if (!isPage(value) || value === $page.get()) return;
	persistPage(value);
	$page.set(value);
};

let stopSync: (() => void) | undefined;

/** Call once from the moodmarks entry. Safe to call again in HMR. */
export const startPageSync = () => {
	if (stopSync) return;

	void pageItem.getValue().then(applyFromStorage);
	const unwatch = pageItem.watch(applyFromStorage);

	const resync = () => {
		void pageItem.getValue().then(applyFromStorage);
	};

	window.addEventListener("focus", resync);
	document.addEventListener("visibilitychange", resync);

	stopSync = () => {
		unwatch();
		window.removeEventListener("focus", resync);
		document.removeEventListener("visibilitychange", resync);
		stopSync = undefined;
	};
};
