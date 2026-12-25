import { offerUndo } from "@/lib/undo";
import { deleteMediaBlobs, touchMediaBlobs } from "./blobs";
import { removeMediaItems, restoreMediaItems } from "./storage";

const plural = (count: number) => (count === 1 ? "" : "s");

/**
 * Deletes items and offers Undo. Stored bytes are kept until the chance to
 * undo is gone, then deleted.
 */
export const deleteMediaWithUndo = async (ids: readonly string[]) => {
  // Before the items go, so a prune never sees them gone with old bytes.
  await touchMediaBlobs(ids);
  const { removed, previousOrder } = await removeMediaItems(ids);
  if (removed.length === 0) return;

  const count = removed.length;
  const storedIds = removed.filter((item) => item.stored).map(({ id }) => id);
  offerUndo({
    message: `Deleted ${count} item${plural(count)}.`,
    undoneMessage: count === 1 ? "Item restored." : `Restored ${count} items.`,
    undo: () => restoreMediaItems(removed, previousOrder),
    onExpire: () => {
      void deleteMediaBlobs(storedIds).catch((cause) =>
        console.error("Could not delete stored media.", cause),
      );
    },
  });
};
