/**
 * Drive sync for the extension: connects the engine to this device's
 * storage and to Google Drive. Any extension page or the background worker
 * may call `runSync`; a Web Lock keeps it to one round at a time across all
 * of them.
 */
import {
  getBookmarks,
  getTags,
  getTagsUnlocked,
  setBookmarksUnlocked,
  setTagsUnlocked,
} from "@/lib/bookmarks/storage";
import { getMediaBlob, getMediaBlobIds, putMediaBlob } from "@/lib/media/blobs";
import { getMediaItems, setMediaItemsUnlocked } from "@/lib/media/items";
import { withWriteLock } from "@/lib/write-lock";
import { createDriveAdapter } from "./drive-adapter";
import { syncLibrary, type LibraryStore } from "./engine";
import {
  forgetDriveToken,
  getDriveToken,
  ReconnectError,
  requestDriveToken,
} from "./google-auth";
import { sameValue } from "./merge";
import {
  deviceIdItem,
  syncBaseItem,
  syncStatusItem,
  updateSyncStatus,
  type SyncAccount,
} from "./settings";

const SYNC_LOCK_NAME = "moodmark-sync";

const readLibraryUnlocked = async () => ({
  bookmarks: await getBookmarks(),
  media: await getMediaItems(),
  tags: await getTagsUnlocked(),
});

const library: LibraryStore = {
  read: async () => ({
    bookmarks: await getBookmarks(),
    media: await getMediaItems(),
    tags: await getTags(),
  }),
  replace: (expected, next) =>
    withWriteLock(async () => {
      if (!sameValue(await readLibraryUnlocked(), expected)) return null;
      await setBookmarksUnlocked(next.bookmarks);
      await setMediaItemsUnlocked(next.media);
      await setTagsUnlocked(next.tags);
      return readLibraryUnlocked();
    }),
  mediaBlobIds: getMediaBlobIds,
  readMediaBlob: getMediaBlob,
  writeMediaBlob: putMediaBlob,
};

const driveFor = (account: SyncAccount) =>
  createDriveAdapter(async (renew) => {
    if (renew) await forgetDriveToken();
    return getDriveToken(account);
  });

const errorMessage = (cause: unknown) =>
  cause instanceof Error ? cause.message : String(cause);

export type SyncOutcome =
  | "disconnected"
  | "unchanged"
  | "synced"
  /** The library changed during the round; run again soon. */
  | "retry"
  /** The error is in the sync status; the next alarm tries again. */
  | "failed";

/** One sync round, or none when Drive is not connected. Never throws. */
export const runSync = (): Promise<SyncOutcome> =>
  navigator.locks.request(SYNC_LOCK_NAME, async () => {
    const { account } = await syncStatusItem.getValue();
    if (!account) return "disconnected";
    try {
      const adapter = driveFor(account);
      const result = await syncLibrary({
        adapter,
        library,
        deviceId: await deviceIdItem.getValue(),
        base: await syncBaseItem.getValue(),
        saveBase: (base) => syncBaseItem.setValue(base),
      });
      if (result.status !== "retry")
        await updateSyncStatus({
          lastSyncAt: Date.now(),
          error: undefined,
          needsReconnect: false,
          // Accounts connected before avatars were shown lack a photo.
          ...(account.photo === undefined && {
            account: await adapter.account(),
          }),
        });
      return result.status;
    } catch (cause) {
      console.warn("Drive sync failed.", cause);
      await updateSyncStatus({
        error: errorMessage(cause),
        needsReconnect: cause instanceof ReconnectError,
      });
      return "failed";
    }
  });

/**
 * Signs in to Google (call from a click: it opens Google's window) and runs
 * the first sync. A different account starts from scratch, so the first
 * round merges this device's library with that Drive instead of deleting.
 */
export const connectDrive = async () => {
  // Under the sync lock, so a round already running never mixes accounts
  // or saves the old account's base over the reset.
  await navigator.locks.request(SYNC_LOCK_NAME, async () => {
    const token = await requestDriveToken(true);
    const account = await createDriveAdapter(async () => token).account();
    const { account: previous } = await syncStatusItem.getValue();
    if (previous?.email !== account.email) await syncBaseItem.setValue(null);
    await updateSyncStatus({
      account,
      error: undefined,
      needsReconnect: false,
    });
  });
  return runSync();
};

/** Stops syncing on this device. Library and Drive files stay as they are. */
export const disconnectDrive = () =>
  navigator.locks.request(SYNC_LOCK_NAME, async () => {
    await forgetDriveToken();
    await syncBaseItem.setValue(null);
    await syncStatusItem.setValue({});
  });
