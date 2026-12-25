/**
 * Board screenshots of each site, one per layout, kept in IndexedDB.
 *
 * In preview mode (live toggle off) a card shows its site's screenshot and
 * only loads the site on hover. The screenshots are taken from the board
 * itself whenever a site is showing live (see `site-shot-capture.ts`), so
 * each one matches its layout exactly.
 *
 * All records are read once into memory when the board opens; their blobs
 * are disk-backed, and an object URL is only made for a shot a card shows.
 */
import type { BoardLayout } from "@/stores/board";

const DB_NAME = "moodmark-site-shots";
const STORE_NAME = "shots";
/** A shot older than this is taken again the next time its site shows live. */
export const SITE_SHOT_REFRESH_MS = 3 * 24 * 60 * 60 * 1000;

type SiteShotRecord = {
  key: string;
  url: string;
  layout: BoardLayout;
  blob: Blob;
  capturedAt: number;
  /**
   * How much of the site's height, from the top, the shot shows. A preview
   * taller than the window, or partly under the nav, can only be partly
   * captured; a fuller capture replaces it later.
   */
  coverage: number;
  /**
   * The width the site was laid out at, in CSS pixels. The board shows the
   * shot at this width times the layout's `--site-scale`, as it shows the
   * live site, so a shot from a different window width is never stretched.
   */
  siteWidth: number;
};

export type SiteShot = SiteShotRecord & { objectUrl?: string };

/** Desktop layouts can stand in for each other; the mobile one cannot. */
const LAYOUT_FAMILIES: Record<BoardLayout, "desktop" | "mobile"> = {
  "2grid": "desktop",
  "moodmark-cs-threeColumn": "desktop",
  "moodmark-cs-long": "desktop",
  "moodmark-cs-fullscreen": "desktop",
  "moodmark-cs-mobile": "mobile",
};

const shots = new Map<string, SiteShot>();
const listeners = new Set<() => void>();
let dbPromise: Promise<IDBDatabase> | undefined;
let loadPromise: Promise<void> | undefined;

const toKey = (url: string, layout: BoardLayout) => `${layout} ${url}`;

const notify = () => {
  for (const listener of listeners) listener();
};

const requestToPromise = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDb = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
};

const getStore = async (mode: IDBTransactionMode) =>
  (await openDb()).transaction(STORE_NAME, mode).objectStore(STORE_NAME);

const forget = (key: string) => {
  const shot = shots.get(key);
  if (shot?.objectUrl) URL.revokeObjectURL(shot.objectUrl);
  shots.delete(key);
};

/** Reads every stored shot into memory. Safe to call repeatedly. */
export const loadSiteShots = () => {
  loadPromise ??= (async () => {
    try {
      const store = await getStore("readonly");
      const records = await requestToPromise<SiteShotRecord[]>(store.getAll());
      for (const record of records) {
        // Shots from before `siteWidth` can't be shown to scale; retake them.
        if (record.siteWidth) shots.set(record.key, record);
      }
      notify();
    } catch (cause) {
      console.error("Could not read site screenshots.", cause);
    }
  })();
  return loadPromise;
};

/** The shot as an image URL, made the first time a card shows it. */
export const getSiteShotSrc = (shot: SiteShot) => {
  shot.objectUrl ??= URL.createObjectURL(shot.blob);
  return shot.objectUrl;
};

/**
 * The screenshot to show for `url` in `layout`: the layout's own, else the
 * newest from another layout of the same family. Stable between changes.
 */
export const getSiteShot = (url: string, layout: BoardLayout) => {
  const exact = shots.get(toKey(url, layout));
  if (exact) return exact;

  let fallback: SiteShot | undefined;
  for (const shot of shots.values()) {
    if (shot.url !== url) continue;
    if (LAYOUT_FAMILIES[shot.layout] !== LAYOUT_FAMILIES[layout]) continue;
    if (!fallback || shot.capturedAt > fallback.capturedAt) fallback = shot;
  }
  return fallback;
};

/**
 * How much of `url` the layout's stored shot covers, or 0 when there is
 * none, it is old enough to take again, or the site is now laid out at a
 * different width (the window was resized).
 */
export const getStoredCoverage = (
  url: string,
  layout: BoardLayout,
  siteWidth: number,
) => {
  const shot = shots.get(toKey(url, layout));
  if (!shot || Date.now() - shot.capturedAt > SITE_SHOT_REFRESH_MS) return 0;
  if (Math.abs(shot.siteWidth - siteWidth) > 1) return 0;
  return shot.coverage;
};

export const saveSiteShot = async (
  url: string,
  layout: BoardLayout,
  blob: Blob,
  coverage: number,
  siteWidth: number,
) => {
  const record: SiteShotRecord = {
    key: toKey(url, layout),
    url,
    layout,
    blob,
    capturedAt: Date.now(),
    coverage,
    siteWidth,
  };
  const store = await getStore("readwrite");
  await requestToPromise(store.put(record));
  forget(record.key);
  shots.set(record.key, record);
  notify();
};

/** Deletes the shots of sites no longer on the board. */
export const pruneSiteShots = async (urls: readonly string[]) => {
  await loadSiteShots();
  const keep = new Set(urls);
  const stale = [...shots.values()].filter((shot) => !keep.has(shot.url));
  if (stale.length === 0) return;

  try {
    const store = await getStore("readwrite");
    await Promise.all(
      stale.map((shot) => requestToPromise(store.delete(shot.key))),
    );
  } catch (cause) {
    console.error("Could not delete old site screenshots.", cause);
    return;
  }
  for (const shot of stale) forget(shot.key);
  notify();
};

export const subscribeSiteShots = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
