import { atom } from "nanostores";
import { PAGE_KEY, pageItem, persistPage } from "@/lib/page";
import { DEFAULT_PAGE, isPage, type Page } from "@/entrypoints/moodmarks/pages";
import { afterSelectMenuClose } from "@/stores/nav";

export type { Page };

const pageFromHash = (): Page | undefined => {
  try {
    const value = decodeURIComponent(window.location.hash.replace(/^#\/?/, ""));
    return isPage(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

const cachedPage = (): Page | undefined => {
  const value = localStorage.getItem(PAGE_KEY);
  return isPage(value) ? value : undefined;
};

const resolveInitialPage = (): Page =>
  pageFromHash() ?? cachedPage() ?? DEFAULT_PAGE.id;

/**
 * Active moodmarks view. In-memory for the tab; WXT storage is the bus
 * that the popup uses to force board/explore when opening this page.
 *
 * Start empty. `isPage` / `DEFAULT_PAGE` live in the page registry, and page
 * modules import this store, so those bindings are still in the TDZ if we
 * read them at module init. `startPageSync()` fills this in before React mounts.
 */
export const $page = atom<Page>("");

export const setPage = (page: Page) => {
  if (!isPage(page)) {
    console.warn(`Ignoring unknown page "${String(page)}".`);
    return;
  }

  afterSelectMenuClose(() => {
    persistPage(page);
    if (page !== $page.get()) $page.set(page);
    if (pageFromHash() !== page)
      window.location.hash = `/${encodeURIComponent(page)}`;
    void pageItem.setValue(page);
  });
};

const applyFromStorage = (value: unknown) => {
  if (!isPage(value) || value === $page.get()) return;
  afterSelectMenuClose(() => {
    persistPage(value);
    $page.set(value);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}#/${encodeURIComponent(value)}`,
    );
  });
};

let stopSync: (() => void) | undefined;

/** Call once from the moodmarks entry. Safe to call again in HMR. */
export const startPageSync = () => {
  if (stopSync) return;

  $page.set(resolveInitialPage());
  const startedFromHash = pageFromHash();
  const applyFromHash = () => {
    const page = pageFromHash();
    if (!page) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}#/${encodeURIComponent(
          $page.get(),
        )}`,
      );
      return;
    }
    if (page === $page.get()) return;
    afterSelectMenuClose(() => {
      persistPage(page);
      $page.set(page);
      void pageItem.setValue(page);
    });
  };

  applyFromHash();
  if (startedFromHash) {
    persistPage(startedFromHash);
    void pageItem.setValue(startedFromHash);
  } else {
    void pageItem.getValue().then(applyFromStorage);
  }
  const unwatch = pageItem.watch(applyFromStorage);

  const resync = () => void pageItem.getValue().then(applyFromStorage);

  window.addEventListener("focus", resync);
  window.addEventListener("hashchange", applyFromHash);
  document.addEventListener("visibilitychange", resync);

  stopSync = () => {
    unwatch();
    window.removeEventListener("focus", resync);
    window.removeEventListener("hashchange", applyFromHash);
    document.removeEventListener("visibilitychange", resync);
    stopSync = undefined;
  };
};
