import { deleteBoard, writeBoard } from "@/lib/canvas/boards";
import { offerUndo } from "@/lib/undo";
import { openCanvasBoard } from "@/stores/canvas";
import type { CanvasBoard } from "@/types/canvas";

/** Deletes a board and offers Undo, which also opens it again. */
export const deleteBoardWithUndo = async ({ id, name }: CanvasBoard) => {
  const removed = await deleteBoard(id);
  if (!removed) return;
  offerUndo({
    message: `Deleted “${name}”.`,
    undoneMessage: `“${name}” is back.`,
    undo: async () => {
      await writeBoard(removed.board, removed.scene);
      openCanvasBoard(id);
    },
  });
};
