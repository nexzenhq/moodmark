import { toast } from "sonner";
import { DeleteUndoShortcutHint } from "@/components/moodmarks/delete-undo-hint";

export const DELETE_UNDO_TOAST_DURATION_MS = 4000;
const DELETE_UNDO_TOAST_ID = "moodmark-delete-undo";

type UndoOptions = {
  message: string;
  /** Puts the deleted things back. */
  undo: () => Promise<void>;
  /** Shown once `undo` succeeds. */
  undoneMessage: string;
  /** Runs once the chance to undo is gone (closed, timed out, replaced). */
  onExpire?: () => void;
};

type PendingUndo = UndoOptions & { settled: boolean };

/** One undo slot for every board: the newest delete replaces the last. */
let pending: PendingUndo | null = null;

export const hasPendingDeleteUndo = () => pending !== null && !pending.settled;

const expire = (snapshot: PendingUndo) => {
  if (snapshot.settled) return;
  snapshot.settled = true;
  if (pending === snapshot) pending = null;
  snapshot.onExpire?.();
};

const performUndo = async (snapshot: PendingUndo) => {
  if (snapshot.settled) return;
  snapshot.settled = true;
  if (pending === snapshot) pending = null;
  toast.dismiss(DELETE_UNDO_TOAST_ID);

  try {
    await snapshot.undo();
    toast.success(snapshot.undoneMessage);
  } catch (cause) {
    console.error("Could not undo delete.", cause);
    toast.error("Could not undo delete.");
    snapshot.onExpire?.();
  }
};

/** Shows the delete toast with Undo (also Cmd/Ctrl+Z). */
export const offerUndo = (options: UndoOptions) => {
  if (pending) expire(pending);
  const snapshot: PendingUndo = { ...options, settled: false };
  pending = snapshot;

  toast.success(options.message, {
    id: DELETE_UNDO_TOAST_ID,
    duration: DELETE_UNDO_TOAST_DURATION_MS,
    cancel: <DeleteUndoShortcutHint />,
    action: {
      label: "Undo",
      onClick: () => {
        void performUndo(snapshot);
      },
    },
    onDismiss: () => expire(snapshot),
    onAutoClose: () => expire(snapshot),
  });
};

export const undoLastDelete = async () => {
  if (!pending || pending.settled) return;
  await performUndo(pending);
};
