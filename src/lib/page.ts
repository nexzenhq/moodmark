import { storage } from "#imports";

export const PAGES = ["board", "explore", "settings"] as const;
export type Page = (typeof PAGES)[number];

export const DEFAULT_PAGE: Page = "board";
export const PAGE_KEY = "moodmark_page";

export const PAGE_LABELS: Record<Page, string> = {
	board: "Moodmarks",
	explore: "Inspirations",
	settings: "Settings",
};

export const pageItem = storage.defineItem<Page>(`local:${PAGE_KEY}`);

export const isPage = (value: unknown): value is Page =>
	typeof value === "string" && (PAGES as readonly string[]).includes(value);

export const readCachedPage = (): Page => {
	const stored = localStorage.getItem(PAGE_KEY);
	return isPage(stored) ? stored : DEFAULT_PAGE;
};

export const persistPage = (page: Page) => {
	localStorage.setItem(PAGE_KEY, page);
};
