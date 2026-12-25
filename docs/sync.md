# Sync

Free sync through the user's own Google Drive. No Moodmark server, so it costs nothing to run, and users only spend their own Drive quota.

Synced: moodmarks, media (with stored bytes) and tags. Not synced yet: canvases, site shots, analyses, preferences and theme.

## Decisions

| Decision                                              | Why                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `drive.appdata` scope only                            | Non-sensitive, so no security assessment. A hidden folder only Moodmark can see.            |
| `identity.launchWebAuthFlow`, not `getAuthToken`      | `getAuthToken` is Google Chrome only. This works in Edge, Brave, Arc and Firefox.           |
| `SyncAdapter` is a plain file store                   | `list`, `read`, `write`, `remove`. A new backend (Dropbox, WebDAV, S3) only moves bytes.    |
| One state file per device, per-record last write wins | No two devices write the same file, so no races (Drive has no conditional writes).          |
| Changes found by diffing against the last synced copy | No `updatedAt` plumbing through every writer; any future writer is picked up automatically. |
| Media bytes named by item id                          | A media item's bytes never change after it is saved.                                        |
| No `storage.sync`, no CRDT                            | `storage.sync` caps at ~100KB. CRDTs are only needed for live collab.                       |

## Code

| File                        | Role                                                                    |
| --------------------------- | ----------------------------------------------------------------------- |
| `lib/sync/merge.ts`         | Pure stamping and merge rules                                           |
| `lib/sync/engine.ts`        | One sync round over a `LibraryStore` and a `SyncAdapter`                |
| `lib/sync/drive-adapter.ts` | Drive REST calls                                                        |
| `lib/sync/google-auth.ts`   | Sign-in and silent token renewal                                        |
| `lib/sync/sync.ts`          | `runSync`, `connectDrive`, `disconnectDrive` for the extension          |
| `lib/sync/triggers.ts`      | Background: on startup, 5s after a library change, every 5 min          |
| `lib/sync/settings.ts`      | Status, base copy and device id in `storage.local`, token in `.session` |

## How a round works

1. Diff the library against the base (last synced copy): new or edited records get `now`, removed ones become tombstones.
2. List Drive. If nothing changed on either side, stop.
3. Read other devices' `state-*.json` and merge: latest `updatedAt` wins, ties broken by content.
4. Upload missing media bytes, then download new ones. Items whose bytes are not in Drive yet wait.
5. Write the merged library locally, only if the user did not change it meanwhile (else retry).
6. Write `state-<deviceId>.json` only if its content changed, so devices settle. Delete bytes of deleted media.

Tombstones are kept (a few bytes each), so a device that comes back after months cannot bring deleted items back. After a reconnect (no base), the device also reads its own old state, so a cleared library is restored from Drive instead of overwriting it.

## Known limits

- **Chrome builds other than dev** (`wxt build`, `wxt zip`) have no pinned extension ID, so Google rejects the sign-in redirect until the Chrome Web Store ID's redirect URI is added.
- **Firefox sign-in is untested in a real browser.** The code path exists, but silent renewal there is unproven; treat Firefox sync as experimental.

## Google setup

- Cloud project `moodmark-518803`, OAuth client type **Web application**, consent screen **External**.
- Redirect URIs (from `identity.getRedirectURL()`):
  - Chrome dev: `https://magkmjlafjmgcopcgogdncjkafhfekoo.chromiumapp.org/` (ID pinned by the dev `key` in `wxt.config.ts`)
  - Firefox: `https://f5290ce62d7560b290d5f66d51fe12de8ad5dc35.extensions.allizom.org/` (add-on ID `moodmark@nexzen.sh`)
  - Chrome Web Store: add `https://<store-id>.chromiumapp.org/` once the store assigns an ID.
- The consent screen is in **Testing**: only listed test users can sign in. Publishing needs a home page and privacy policy on the Branding page.
- Forks: create your own client and set `WXT_GOOGLE_CLIENT_ID` in `.env`.
