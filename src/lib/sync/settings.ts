/**
 * What sync keeps on this device. The Drive token lives in session storage,
 * so it is dropped when the browser closes and never written to disk.
 */
import { storage } from "#imports";
import type { SyncData } from "./types";

export const SYNC_STATUS_KEY = "moodmark_sync";

export type SyncAccount = {
  email: string;
  name: string;
  /** Google profile picture URL; empty when the account has none. */
  photo?: string;
};

export type SyncStatus = {
  /** Set while connected. */
  account?: SyncAccount;
  lastSyncAt?: number;
  /** The last failure, cleared by the next successful sync. */
  error?: string;
  /** Set when Google needs the user to sign in again. */
  needsReconnect?: boolean;
};

export const syncStatusItem = storage.defineItem<SyncStatus>(
  `local:${SYNC_STATUS_KEY}`,
  { fallback: {} },
);

/** Names this device's state file. Kept when disconnecting. */
export const deviceIdItem = storage.defineItem<string>(
  "local:moodmark_sync_device",
  { init: () => crypto.randomUUID() },
);

export type SyncBase = {
  /** The library as of the last sync, with every record's stamp. */
  data: SyncData;
  /** Remote files (except our own state) by name, with the modified time last seen. */
  seen: Record<string, number>;
  /** Hash of the state this device last wrote, to skip identical writes; empty while a write is owed. */
  ownDigest: string;
};

export const syncBaseItem = storage.defineItem<SyncBase | null>(
  "local:moodmark_sync_base",
  { fallback: null },
);

export type DriveToken = { accessToken: string; expiresAt: number };

export const driveTokenItem = storage.defineItem<DriveToken | null>(
  "session:moodmark_sync_token",
  { fallback: null },
);

export const updateSyncStatus = async (update: Partial<SyncStatus>) =>
  syncStatusItem.setValue({ ...(await syncStatusItem.getValue()), ...update });
