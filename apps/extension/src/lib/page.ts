import { storage } from "#imports";

export const PAGE_KEY = "moodmark_page";
export type Page = string;

export const pageItem = storage.defineItem<Page>(`local:${PAGE_KEY}`);

export const persistPage = (page: Page) => {
  localStorage.setItem(PAGE_KEY, page);
};
