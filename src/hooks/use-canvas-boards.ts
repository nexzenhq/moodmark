import { useCallback, useEffect } from "react";
import { useStorageChange } from "@/hooks/use-storage-change";
import {
  CANVAS_REVISION_KEY,
  createBoard,
  getBoards,
  getCurrentBoardId,
  pruneCanvasFiles,
} from "@/lib/canvas/boards";
import {
  $canvasBoardId,
  openCanvasBoard,
  setCanvasBoards,
} from "@/stores/canvas";

const REVISION_KEYS = [CANVAS_REVISION_KEY];
export const FIRST_BOARD_NAME = "My canvas";

/** Two tabs opening an empty canvas must not both make the first board. */
const getOrCreateBoards = () =>
  navigator.locks.request("moodmark-canvas-boards", async () => {
    const boards = await getBoards();
    return boards.length > 0 ? boards : [await createBoard(FIRST_BOARD_NAME)];
  });

/** Keeps the board list, and which board is open, in step with storage. */
export const useCanvasBoards = () => {
  const refresh = useCallback(async () => {
    const boards = await getOrCreateBoards();
    setCanvasBoards(boards);
    const wanted = $canvasBoardId.get() || getCurrentBoardId();
    const board = boards.find(({ id }) => id === wanted) ?? boards[0];
    if (board) openCanvasBoard(board.id);
  }, []);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads canvas boards from storage and prunes unused files
  useEffect(() => {
    void refresh()
      .then(pruneCanvasFiles)
      .catch((cause) => console.error("Could not load the canvas.", cause));
  }, [refresh]);
  useStorageChange(REVISION_KEYS, () => void refresh());
};
