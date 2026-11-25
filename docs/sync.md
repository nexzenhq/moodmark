# Sync spec

Draft. Free sync to the user's own Google Drive, behind an adapter so other backends can plug in.

## Decisions

| Decision                                             | Why                                                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `drive.appdata` scope only                           | Non-sensitive, no security assessment. Hidden folder users can't mess up.          |
| `identity.launchWebAuthFlow`, not `getAuthToken`     | `getAuthToken` is Google Chrome only. This works in Edge, Brave, Arc and Firefox.  |
| `SyncAdapter` interface                              | Dropbox, WebDAV or S3/R2 become small community PRs.                               |
| One state file per device + per-item last-write-wins | No two devices write the same file, so no races (Drive has no conditional writes). |
| Blobs named by SHA-256                               | Same bytes upload once.                                                            |
| No `storage.sync`                                    | ~100KB cap.                                                                        |
| No CRDT yet                                          | Only needed for live collab (paid tier).                                           |

## Auth

- Permissions: `identity`, `alarms`.
- Google OAuth client (Web app). Redirect URI from `identity.getRedirectURL()`. Pin dev extension ID with a manifest `key`.
- Implicit flow, ~1h token. Expired: retry with `interactive: false`, else show "Reconnect Drive".
- Token in `storage.session`. Account info in `storage.local`.

## Adapter

```ts
interface SyncAdapter {
	connect(interactive: boolean): Promise<void>;
	disconnect(): Promise<void>;
	listStates(): Promise<{ name: string; modifiedAt: number }[]>;
	readState(name: string): Promise<SyncState>;
	writeState(name: string, state: SyncState): Promise<void>;
	listBlobs(): Promise<Set<string>>;
	putBlob(hash: string, blob: Blob): Promise<void>;
	getBlob(hash: string): Promise<Blob>;
	deleteBlob(hash: string): Promise<void>;
}
```

Remote: `state-<deviceId>.json` per device, `blob-<sha256>` per file.

## Data model

```ts
type Synced<T> = T & { updatedAt: number; deleted?: true };

type SyncState = {
	version: 1;
	deviceId: string;
	writtenAt: number;
	bookmarks: Record<string, Synced<Bookmark>>;
	media: Record<string, Synced<MediaItem & { hash?: string }>>;
	tags: Record<string, Synced<{ name: string }>>;
	tagOrder: { value: string[]; updatedAt: number };
};
```

- Add `updatedAt` to `Bookmark` and `MediaItem`.
- Deletes become tombstones.
- Not synced: site shots, theme.

## Sync loop

Background worker, under `lib/write-lock.ts`. Runs on startup, on local change (5s debounce) and every 5 min.

1. Pull remote states, merge: highest `updatedAt` wins, tie goes to higher `deviceId`.
2. Download missing blobs, upload new ones.
3. Write own state if changed.

GC: tombstones after 30 days, unreferenced blobs after 7 days.
