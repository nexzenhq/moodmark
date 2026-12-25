import type { Bookmark, MediaItem } from "@/types";

/** One record as it travels between devices; deletes stay as tombstones. */
export type SyncRecord<T> =
  | { updatedAt: number; value: T; deleted?: never }
  | { updatedAt: number; deleted: true; value?: never };

export type SyncCollection<T> = Record<string, SyncRecord<T>>;

/** A single value that changes as a whole, like the tag order. */
export type SyncRegister<T> = { updatedAt: number; value: T };

export type SyncData = {
  bookmarks: SyncCollection<Bookmark>;
  media: SyncCollection<MediaItem>;
  tags: SyncRegister<string[]>;
};

/** The JSON each device writes to `state-<deviceId>.json`. */
export type SyncState = SyncData & {
  version: 1;
  deviceId: string;
  writtenAt: number;
};

/** The library as it is stored on this device. */
export type LocalLibrary = {
  bookmarks: Bookmark[];
  media: MediaItem[];
  tags: string[];
};

export type RemoteFile = { name: string; modifiedAt: number };

/**
 * A plain file store in the user's own cloud. The sync engine owns every
 * file name and all merge logic, so a new backend (Dropbox, WebDAV, S3)
 * only has to move bytes.
 */
export interface SyncAdapter {
  list(): Promise<RemoteFile[]>;
  read(name: string): Promise<Blob>;
  write(name: string, data: Blob): Promise<void>;
  remove(name: string): Promise<void>;
}
