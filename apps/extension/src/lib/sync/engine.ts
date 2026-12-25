/**
 * One sync round, independent of the browser: the library and the remote
 * store come in as interfaces, so `engine.test.ts` runs it end to end with
 * in-memory devices.
 *
 * Remote layout: `state-<deviceId>.json` per device (only that device writes
 * it, so there are no write races) and `media-<itemId>` per stored image or
 * video (a media item's bytes never change after it is saved).
 */
import { hasTag, mergeVocabulary } from "@/lib/bookmarks/tags";
import { DEFAULT_TAGS } from "@/lib/data/baseData";
import type { Bookmark, MediaItem } from "@/types";
import {
  applyToList,
  liveValues,
  mergeData,
  sameValue,
  stableStringify,
  stampCollection,
  stampLibrary,
  stampRegister,
} from "./merge";
import type { SyncBase } from "./settings";
import type {
  LocalLibrary,
  SyncAdapter,
  SyncCollection,
  SyncData,
  SyncState,
} from "./types";

const STATE_PREFIX = "state-";
const MEDIA_PREFIX = "media-";

export const stateFileName = (deviceId: string) =>
  `${STATE_PREFIX}${deviceId}.json`;
const mediaFileName = (id: string) => `${MEDIA_PREFIX}${id}`;

/** The device's library, as the engine needs to read and replace it. */
export type LibraryStore = {
  read(): Promise<LocalLibrary>;
  /**
   * Writes `next` only if the library still equals `expected`, and returns
   * what was stored; `null` when the user changed something meanwhile.
   */
  replace(
    expected: LocalLibrary,
    next: LocalLibrary,
  ): Promise<LocalLibrary | null>;
  mediaBlobIds(): Promise<Set<string>>;
  readMediaBlob(id: string): Promise<Blob | undefined>;
  writeMediaBlob(id: string, blob: Blob): Promise<void>;
};

export type SyncContext = {
  adapter: SyncAdapter;
  library: LibraryStore;
  deviceId: string;
  base: SyncBase | null;
  /**
   * Called once the merged library is stored locally, and again at the end:
   * a round that fails after changing the library must still remember it,
   * or the next round would read the user's later deletes as never synced.
   */
  saveBase: (base: SyncBase) => Promise<void>;
  now?: number;
};

export type SyncResult =
  | { status: "unchanged" }
  /** The library changed during the round; nothing local was written. */
  | { status: "retry" }
  | { status: "synced" };

const isRecordMap = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const parseState = async (blob: Blob): Promise<SyncState | null> => {
  try {
    const state = JSON.parse(await blob.text()) as Partial<SyncState>;
    if (state.version !== 1) return null;
    if (!isRecordMap(state.bookmarks) || !isRecordMap(state.media)) return null;
    if (!Array.isArray(state.tags?.value)) return null;
    return state as SyncState;
  } catch {
    return null;
  }
};

const digest = async (value: unknown) => {
  const bytes = new TextEncoder().encode(stableStringify(value));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const withoutIds = <T>(collection: SyncCollection<T>, ids: Set<string>) =>
  Object.fromEntries(
    Object.entries(collection).filter(([id]) => !ids.has(id)),
  ) as SyncCollection<T>;

const byId = <T extends { id: string }>(items: readonly T[]) =>
  new Map(items.map((item) => [item.id, item]));

/**
 * The merged library laid over this device's lists, minus `pending` media.
 * On a first sync, this device's own custom tags join the list too.
 */
const toLocal = (
  local: LocalLibrary,
  merged: SyncData,
  pending: Set<string>,
  firstSync: boolean,
): LocalLibrary => {
  const bookmarks = applyToList<Bookmark>(
    local.bookmarks,
    byId(liveValues(merged.bookmarks)),
  );
  const media = applyToList<MediaItem>(
    local.media,
    byId(liveValues(merged.media).filter(({ id }) => !pending.has(id))),
  );
  // A tag in use is never missing from the list, whichever list won.
  // Defaults are left out, so a new device does not restore ones removed.
  const tags = mergeVocabulary(merged.tags.value, [
    ...(firstSync
      ? local.tags.filter((tag) => !hasTag(DEFAULT_TAGS, tag))
      : []),
    ...bookmarks.flatMap((bookmark) => bookmark.tags),
    ...media.flatMap((item) => item.tags),
  ]);
  return { bookmarks, media, tags };
};

export const syncLibrary = async ({
  adapter,
  library,
  deviceId,
  base,
  saveBase,
  now = Date.now(),
}: SyncContext): Promise<SyncResult> => {
  const local = await library.read();
  const stamped = stampLibrary(base?.data ?? null, local, now);

  const files = await adapter.list();
  const ownName = stateFileName(deviceId);
  // With no base (a reconnect), this device's own state is read too, so a
  // library cleared meanwhile does not overwrite what Drive still holds.
  const states = files.filter(
    ({ name }) => name.startsWith(STATE_PREFIX) && (name !== ownName || !base),
  );
  // Media files count too: bytes uploaded after their state was written
  // must still wake up devices that are waiting for them.
  const seen = Object.fromEntries(
    files
      .filter(({ name }) => name !== ownName)
      .map(({ name, modifiedAt }) => [name, modifiedAt]),
  );
  const ownExists = files.some(({ name }) => name === ownName);
  if (
    base?.ownDigest &&
    ownExists &&
    sameValue(stamped, base.data) &&
    sameValue(seen, base.seen)
  )
    return { status: "unchanged" };

  const remote = await Promise.all(
    states.map(async ({ name }) => parseState(await adapter.read(name))),
  );
  const merged = mergeData([
    stamped,
    ...remote.flatMap((state) => state ?? []),
  ]);
  // Stamp 0 means no device has synced its tag list yet: this one claims it.
  if (merged.tags.updatedAt === 0)
    merged.tags = { ...merged.tags, updatedAt: now };

  // Bytes go up before the state that lists them, so other devices never
  // see a stored item they cannot download.
  const remoteMedia = new Set(files.map(({ name }) => name));
  for (const item of local.media) {
    const name = mediaFileName(item.id);
    if (!item.stored || remoteMedia.has(name)) continue;
    if (merged.media[item.id]?.deleted) continue;
    const blob = await library.readMediaBlob(item.id);
    if (!blob) continue;
    await adapter.write(name, blob);
    remoteMedia.add(name);
  }

  // Items whose bytes have not reached Drive yet wait for a later round.
  const localBlobs = await library.mediaBlobIds();
  const localMedia = new Set(local.media.map(({ id }) => id));
  const pending = new Set<string>();
  for (const item of liveValues(merged.media)) {
    if (!item.stored || localBlobs.has(item.id)) continue;
    const name = mediaFileName(item.id);
    if (remoteMedia.has(name))
      await library.writeMediaBlob(item.id, await adapter.read(name));
    else if (!localMedia.has(item.id)) pending.add(item.id);
  }

  const stored = await library.replace(
    local,
    toLocal(local, merged, pending, !base),
  );
  if (!stored) return { status: "retry" };

  // The base is what this device now holds, stamped as merged. Values the
  // store normalized on write get a fresh stamp, so they are not seen as
  // edits next round.
  const settled = { ...merged, media: withoutIds(merged.media, pending) };
  const data: SyncData = {
    bookmarks: stampCollection(settled.bookmarks, stored.bookmarks, now),
    media: stampCollection(settled.media, stored.media, now),
    tags: stampRegister(settled.tags, stored.tags, now),
  };
  // An empty digest marks our state as not written yet: until a round
  // writes it, the next one cannot stop early as unchanged.
  await saveBase({ data, seen, ownDigest: "" });

  // Writing only when the content changed lets devices settle instead of
  // answering each other's writes forever.
  const ownData = mergeData([merged, data]);
  const ownDigest = await digest(ownData);
  if (!ownExists || ownDigest !== base?.ownDigest) {
    const state: SyncState = {
      version: 1,
      deviceId,
      writtenAt: now,
      ...ownData,
    };
    await adapter.write(
      ownName,
      new Blob([JSON.stringify(state)], { type: "application/json" }),
    );
  }

  for (const name of remoteMedia) {
    if (!name.startsWith(MEDIA_PREFIX)) continue;
    if (merged.media[name.slice(MEDIA_PREFIX.length)]?.deleted)
      await adapter.remove(name);
  }

  await saveBase({ data, seen, ownDigest });
  return { status: "synced" };
};
