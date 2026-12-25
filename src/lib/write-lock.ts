/**
 * Every library mutation reads, changes, then writes a whole list. Running
 * them one at a time stops overlapping calls (e.g. two quick favourite
 * clicks, or a popup save during a board import) from overwriting each
 * other's result.
 *
 * The Web Locks API is shared by every page of the extension's origin, so the
 * popup, the moodmarks tabs, the save window and the background worker all
 * queue on one lock. Bookmarks, media and tags share it because tag edits
 * touch all three. Without the API, mutations are still serialized within
 * this document.
 */
const WRITE_LOCK_NAME = "moodmark-storage-write";
let pendingWrite: Promise<unknown> = Promise.resolve();

export const withWriteLock = <T>(task: () => Promise<T>): Promise<T> => {
  const locks = globalThis.navigator?.locks;
  // The lock is held until the task's promise settles.
  if (locks) return locks.request(WRITE_LOCK_NAME, task) as Promise<T>;

  const result = pendingWrite.then(task, task);
  pendingWrite = result.catch(() => undefined);
  return result;
};
