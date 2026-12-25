/**
 * The bytes of stored media items, kept in IndexedDB and keyed by item id.
 * The metadata lives in `storage.local` (`items.ts`); only items with
 * `stored: true` have a record here.
 *
 * Records are read on demand. An object URL is made only for an item a card
 * or the lightbox is showing, shared while anything shows it, and revoked
 * once nothing does.
 */
const DB_NAME = "moodmark-media";
const STORE_NAME = "files";
/**
 * A record with no matching item is deleted by `pruneMediaBlobs`, unless it
 * was saved or touched more recently than this: the save window writes the
 * bytes before the item, and a deleted item's bytes wait out its undo toast
 * (`touchMediaBlobs` restarts the clock on delete).
 */
const ORPHAN_GRACE_MS = 10 * 60 * 1000;

type MediaBlobRecord = {
  id: string;
  blob: Blob;
  size: number;
  savedAt: number;
};

let dbPromise: Promise<IDBDatabase> | undefined;

const requestToPromise = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDb = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  // A failed open must not stick; the next call tries again.
  dbPromise.catch(() => {
    dbPromise = undefined;
  });
  return dbPromise;
};

const getStore = async (mode: IDBTransactionMode) =>
  (await openDb()).transaction(STORE_NAME, mode).objectStore(STORE_NAME);

export const putMediaBlob = async (id: string, blob: Blob) => {
  const record: MediaBlobRecord = {
    id,
    blob,
    size: blob.size,
    savedAt: Date.now(),
  };
  const store = await getStore("readwrite");
  await requestToPromise(store.put(record));
  forgetUrl(id);
};

/**
 * Restarts the orphan grace period, so no tab prunes the bytes of items
 * that were just deleted while their delete can still be undone.
 */
export const touchMediaBlobs = async (ids: readonly string[]) => {
  if (ids.length === 0) return;
  const store = await getStore("readwrite");
  await Promise.all(
    ids.map(async (id) => {
      const record = await requestToPromise<MediaBlobRecord | undefined>(
        store.get(id),
      );
      if (record)
        await requestToPromise(store.put({ ...record, savedAt: Date.now() }));
    }),
  );
};

export const getMediaBlob = async (id: string): Promise<Blob | undefined> => {
  const store = await getStore("readonly");
  const record = await requestToPromise<MediaBlobRecord | undefined>(
    store.get(id),
  );
  return record?.blob;
};

/** Ids of every item whose bytes are stored. */
export const getMediaBlobIds = async () => {
  const store = await getStore("readonly");
  const keys = await requestToPromise(store.getAllKeys());
  return new Set(keys.map(String));
};

export const deleteMediaBlobs = async (ids: readonly string[]) => {
  if (ids.length === 0) return;
  const store = await getStore("readwrite");
  await Promise.all(ids.map((id) => requestToPromise(store.delete(id))));
  for (const id of ids) forgetUrl(id);
};

export const clearMediaBlobs = async () => {
  const store = await getStore("readwrite");
  await requestToPromise(store.clear());
  for (const id of urls.keys()) forgetUrl(id);
};

/** Size and save time of every record, by id. Blobs stay on disk. */
const readSizes = async () => {
  const store = await getStore("readonly");
  const sizes = new Map<string, { size: number; savedAt: number }>();
  await new Promise<void>((resolve, reject) => {
    const request = store.openCursor();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        resolve();
        return;
      }
      const record = cursor.value as MediaBlobRecord;
      sizes.set(record.id, { size: record.size, savedAt: record.savedAt });
      cursor.continue();
    };
  });
  return sizes;
};

/** Total bytes stored, and how many records. */
export const getMediaStorageUsage = async () => {
  const sizes = await readSizes();
  let bytes = 0;
  for (const { size } of sizes.values()) bytes += size;
  return { bytes, count: sizes.size };
};

/** Bytes of the given records, for export size estimates. */
export const getMediaBlobSizes = async (ids: readonly string[]) => {
  const sizes = await readSizes();
  return ids.reduce((total, id) => total + (sizes.get(id)?.size ?? 0), 0);
};

/**
 * Deletes records whose item is gone (deleted with no undo, a save window
 * closed without saving), once they are past the grace period.
 */
export const pruneMediaBlobs = async (keepIds: readonly string[]) => {
  const keep = new Set(keepIds);
  const sizes = await readSizes();
  const now = Date.now();
  const stale = [...sizes]
    .filter(
      ([id, { savedAt }]) => !keep.has(id) && now - savedAt > ORPHAN_GRACE_MS,
    )
    .map(([id]) => id);
  await deleteMediaBlobs(stale);
};

type UrlEntry = {
  users: number;
  promise: Promise<string | undefined>;
  url?: string;
};

const urls = new Map<string, UrlEntry>();

const forgetUrl = (id: string) => {
  const entry = urls.get(id);
  if (!entry) return;
  urls.delete(id);
  if (entry.url) URL.revokeObjectURL(entry.url);
};

/**
 * An object URL for a stored item's bytes, shared by everything showing it.
 * Pair every call with `releaseMediaUrl`.
 */
export const acquireMediaUrl = (id: string) => {
  const existing = urls.get(id);
  if (existing) {
    existing.users += 1;
    return existing.promise;
  }

  const entry: UrlEntry = {
    users: 1,
    promise: Promise.resolve(undefined),
  };
  entry.promise = getMediaBlob(id)
    .then((blob) => {
      if (!blob) return undefined;
      // Released (or replaced) while the read was in flight.
      if (urls.get(id) !== entry) return undefined;
      entry.url = URL.createObjectURL(blob);
      return entry.url;
    })
    .catch((cause) => {
      console.error("Could not read stored media.", cause);
      return undefined;
    });
  urls.set(id, entry);
  return entry.promise;
};

export const releaseMediaUrl = (id: string) => {
  const entry = urls.get(id);
  if (!entry) return;
  entry.users -= 1;
  if (entry.users <= 0) forgetUrl(id);
};
