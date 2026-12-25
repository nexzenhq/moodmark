/**
 * Canvas boards in IndexedDB. Kept apart from Excalidraw, so Settings and
 * backups can read boards without loading the editor.
 *
 * - `boards`: names and colors, one small record each.
 * - `scenes`: each board's elements and view, keyed by board id.
 * - `files`: image bytes, keyed by their SHA-256, shared by every board.
 */
import type { CanvasBoard } from "@/types/canvas";

const DB_NAME = "moodmark-canvas";
const STORES = ["boards", "scenes", "files"] as const;
type StoreName = (typeof STORES)[number];

/** An Excalidraw element as stored; checked by `restoreElements` on load. */
export type StoredElement = Record<string, unknown> & {
  id: string;
  type: string;
};

export type CanvasScene = {
  id: string;
  /** Includes deleted elements for a while, so other tabs learn of them. */
  elements: StoredElement[];
  view?: { scrollX: number; scrollY: number; zoom: number };
  gridMode?: boolean;
};

/** Our own hashes, and the ids Excalidraw gives images it adds itself. */
export const CANVAS_FILE_ID_PATTERN = /^[\w-]{1,80}$/;

export type CanvasFile = {
  id: string;
  blob: Blob;
  /** Unused files younger than the grace period are kept. */
  savedAt: number;
};

let dbPromise: Promise<IDBDatabase> | undefined;

export const requestToPromise = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDb = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      for (const name of STORES)
        request.result.createObjectStore(name, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      // Another tab wants to upgrade or delete it: don't stand in the way.
      db.onversionchange = () => {
        db.close();
        dbPromise = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
  // A failed open must not stick; the next call tries again.
  dbPromise.catch(() => {
    dbPromise = undefined;
  });
  return dbPromise;
};

/**
 * One transaction over the given stores. Resolves once it has committed, so
 * a rejected write is never mistaken for a saved one.
 */
export const withStores = async <T>(
  names: readonly StoreName[],
  mode: IDBTransactionMode,
  task: (store: (name: StoreName) => IDBObjectStore) => Promise<T> | T,
): Promise<T> => {
  const transaction = (await openDb()).transaction([...names], mode);
  const committed = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("The write was cancelled."));
  });
  committed.catch(() => undefined);
  try {
    const result = await task((name) => transaction.objectStore(name));
    await committed;
    return result;
  } catch (cause) {
    // Nothing half-written; a failed request may have aborted it already.
    try {
      transaction.abort();
    } catch {
      // Already finished.
    }
    throw cause;
  }
};

export const readBoards = () =>
  withStores(["boards"], "readonly", (store) =>
    requestToPromise<CanvasBoard[]>(store("boards").getAll()),
  );

export const readScene = (id: string) =>
  withStores(["scenes"], "readonly", (store) =>
    requestToPromise<CanvasScene | undefined>(store("scenes").get(id)),
  );

export const readScenes = () =>
  withStores(["scenes"], "readonly", (store) =>
    requestToPromise<CanvasScene[]>(store("scenes").getAll()),
  );

export const readFile = (id: string) =>
  withStores(["files"], "readonly", (store) =>
    requestToPromise<CanvasFile | undefined>(store("files").get(id)),
  );

export const writeFile = (id: string, blob: Blob) =>
  withStores(["files"], "readwrite", async (store) => {
    const record: CanvasFile = { id, blob, savedAt: Date.now() };
    await requestToPromise(store("files").put(record));
  });

/** The files a scene shows, deleted elements included. */
export const sceneFileIds = (scenes: readonly CanvasScene[]) => {
  const ids = new Set<string>();
  for (const { elements } of scenes) {
    for (const { fileId } of elements) {
      if (typeof fileId === "string") ids.add(fileId);
    }
  }
  return ids;
};

/** A dropped image is saved before the scene that shows it. */
const ORPHAN_GRACE_MS = 10 * 60 * 1000;

/** Deletes image bytes no board shows any more. */
export const pruneFiles = () =>
  withStores(["scenes", "files"], "readwrite", async (store) => {
    const keep = sceneFileIds(
      await requestToPromise<CanvasScene[]>(store("scenes").getAll()),
    );
    const now = Date.now();
    await new Promise<void>((resolve, reject) => {
      const request = store("files").openCursor();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          resolve();
          return;
        }
        const file = cursor.value as CanvasFile;
        if (!keep.has(file.id) && now - file.savedAt > ORPHAN_GRACE_MS)
          cursor.delete();
        cursor.continue();
      };
    });
  });
