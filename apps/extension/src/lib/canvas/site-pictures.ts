/**
 * How each site on a board last looked, for when it isn't live. Unlike the
 * Moodmarks board's screenshots these belong to one site on one board, and
 * show it as it was left: scrolled, filled in, at its own width.
 *
 * Kept in this browser only. The open board's are in memory.
 */
import { requestToPromise } from "@/lib/canvas/db";
import type { CanvasSiteData } from "@/types/canvas";

const DB_NAME = "moodmark-canvas-pictures";
const DB_VERSION = 2;
const STORE_NAME = "pictures";

type PictureRecord = {
  /** `boardId/elementId`. */
  key: string;
  url: string;
  siteWidth: number;
  blob: Blob;
  width: number;
  height: number;
};

export type SitePicture = PictureRecord & { objectUrl?: string };

const pictures = new Map<string, SitePicture>();
const listeners = new Set<() => void>();
let openBoardId = "";
let dbPromise: Promise<IDBDatabase> | undefined;

const openDb = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      // Version 1 could hold empty pictures, and dead object URLs.
      const { objectStoreNames } = request.result;
      if (objectStoreNames.contains(STORE_NAME))
        request.result.deleteObjectStore(STORE_NAME);
      request.result.createObjectStore(STORE_NAME, { keyPath: "key" });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
  dbPromise.catch(() => {
    dbPromise = undefined;
  });
  return dbPromise;
};

const getStore = async (mode: IDBTransactionMode) =>
  (await openDb()).transaction(STORE_NAME, mode).objectStore(STORE_NAME);

const toKey = (elementId: string) => `${openBoardId}/${elementId}`;

const forget = (key: string) => {
  const picture = pictures.get(key);
  if (picture?.objectUrl) URL.revokeObjectURL(picture.objectUrl);
  pictures.delete(key);
};

const notify = () => {
  for (const listener of listeners) listener();
};

/**
 * Reads a board's pictures before it opens, and deletes those of elements it
 * no longer remembers. Never rejects: a board opens without its pictures.
 */
export const loadSitePictures = async (
  boardId: string,
  elementIds: ReadonlySet<string>,
  /** False once another board was opened; its pictures stay as they are. */
  isCurrent: () => boolean,
) => {
  try {
    const store = await getStore("readwrite");
    const prefix = `${boardId}/`;
    const records = await requestToPromise<PictureRecord[]>(
      store.getAll(IDBKeyRange.bound(prefix, `${prefix}￿`)),
    );
    if (!isCurrent()) return;
    for (const key of pictures.keys()) forget(key);
    openBoardId = boardId;
    for (const record of records) {
      if (elementIds.has(record.key.slice(prefix.length)))
        pictures.set(record.key, record);
      else store.delete(record.key);
    }
    notify();
  } catch (cause) {
    if (isCurrent()) openBoardId = boardId;
    console.error("Could not read the sites' pictures.", cause);
  }
};

/** Deletes the pictures of boards that are gone. */
export const pruneSitePictures = async (boardIds: readonly string[]) => {
  const keep = new Set(boardIds);
  const store = await getStore("readwrite");
  const keys = await requestToPromise(store.getAllKeys());
  for (const key of keys) {
    if (typeof key === "string" && !keep.has(key.split("/")[0] ?? ""))
      store.delete(key);
  }
};

/** The picture to show, unless the site was since changed to another. */
export const getSitePicture = (
  elementId: string,
  { url, siteWidth }: CanvasSiteData,
) => {
  const picture = pictures.get(toKey(elementId));
  return picture?.url === url && picture.siteWidth === siteWidth
    ? picture
    : undefined;
};

export const getSitePictureSrc = (picture: SitePicture) => {
  picture.objectUrl ??= URL.createObjectURL(picture.blob);
  return picture.objectUrl;
};

export const saveSitePicture = async (
  boardId: string,
  elementId: string,
  picture: Omit<PictureRecord, "key">,
) => {
  const record: PictureRecord = { ...picture, key: `${boardId}/${elementId}` };
  if (boardId === openBoardId) {
    forget(record.key);
    // A copy: showing it adds an object URL, which must never be stored.
    pictures.set(record.key, { ...record });
    notify();
  }
  const store = await getStore("readwrite");
  await requestToPromise(store.put(record));
};

export const subscribeSitePictures = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
