import { storage } from "#imports";
import {
  pruneFiles,
  readBoards,
  readScene,
  readScenes,
  requestToPromise,
  withStores,
  type CanvasScene,
  type StoredElement,
} from "@/lib/canvas/db";
import { toKnownElements } from "@/lib/canvas/compat";
import { toCanvasItem } from "@/lib/canvas/item-data";
import { pruneSitePictures } from "@/lib/canvas/site-pictures";
import type { CanvasBoard } from "@/types/canvas";

export const DEFAULT_BOARD_BACKGROUND = "#ffffff";
export const BOARD_BACKGROUNDS = [
  "#ffffff",
  "#f8f9fa",
  "#f5faff",
  "#fffce8",
  "#fdf8f6",
  "#e9ecef",
] as const;

/** Changes with every board change, so every tab re-reads the list. */
export const CANVAS_REVISION_KEY = "moodmark_canvas_revision";
const REVISION_ITEM = `local:${CANVAS_REVISION_KEY}` as const;
const CURRENT_BOARD_KEY = "moodmark_canvas_board";

const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

const byCreation = (a: CanvasBoard, b: CanvasBoard) =>
  a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1);

/** A clean board record from stored or imported data, or `null`. */
export const toCanvasBoard = (value: unknown): CanvasBoard | null => {
  if (value === null || typeof value !== "object") return null;
  const board = value as Record<string, unknown>;
  if (typeof board.id !== "string" || !board.id) return null;
  const createdAt = Number(board.createdAt);
  const updatedAt = Number(board.updatedAt);
  return {
    id: board.id,
    name:
      (typeof board.name === "string" && board.name.trim().slice(0, 80)) ||
      "Untitled board",
    background: isHexColor(board.background)
      ? board.background
      : DEFAULT_BOARD_BACKGROUND,
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
  };
};

/** Tells every tab to read the board list again. */
export const announceBoardsChange = () =>
  storage.setItem(REVISION_ITEM, crypto.randomUUID());

export const getBoards = async () =>
  (await readBoards())
    .flatMap((board) => toCanvasBoard(board) ?? [])
    .sort(byCreation);

/** Which board this browser last showed. Only a hint: it may be deleted. */
export const getCurrentBoardId = () => localStorage.getItem(CURRENT_BOARD_KEY);
export const setCurrentBoardId = (id: string) =>
  localStorage.setItem(CURRENT_BOARD_KEY, id);

const newBoard = (name: string, background: string): CanvasBoard => ({
  id: crypto.randomUUID(),
  name,
  background,
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

export const writeBoard = async (board: CanvasBoard, scene?: CanvasScene) => {
  await withStores(["boards", "scenes"], "readwrite", async (store) => {
    await requestToPromise(store("boards").put(board));
    if (scene) await requestToPromise(store("scenes").put(scene));
  });
  await announceBoardsChange();
};

export const createBoard = async (
  name: string,
  background: string = DEFAULT_BOARD_BACKGROUND,
) => {
  const board = newBoard(name, background);
  await writeBoard(board, { id: board.id, elements: [] });
  return board;
};

export const updateBoard = async (
  id: string,
  change: Partial<Pick<CanvasBoard, "name" | "background">>,
) => {
  await withStores(["boards"], "readwrite", async (store) => {
    const board = toCanvasBoard(
      await requestToPromise(store("boards").get(id)),
    );
    if (!board) return;
    await requestToPromise(
      store("boards").put(
        toCanvasBoard({ ...board, ...change, updatedAt: Date.now() }),
      ),
    );
  });
  await announceBoardsChange();
};

export const duplicateBoard = async (board: CanvasBoard) => {
  const copy = newBoard(`${board.name} copy`, board.background);
  const scene = await readScene(board.id);
  await writeBoard(copy, {
    ...scene,
    id: copy.id,
    elements: scene?.elements ?? [],
  });
  return copy;
};

/** Deletes a board and returns what `restoreBoard` needs to put it back. */
export const deleteBoard = async (id: string) => {
  const removed = await withStores(
    ["boards", "scenes"],
    "readwrite",
    async (store) => {
      const board = toCanvasBoard(
        await requestToPromise(store("boards").get(id)),
      );
      const scene = await requestToPromise<CanvasScene | undefined>(
        store("scenes").get(id),
      );
      store("boards").delete(id);
      store("scenes").delete(id);
      return board && { board, scene: scene ?? { id, elements: [] } };
    },
  );
  await announceBoardsChange();
  return removed;
};

export const clearBoards = async () => {
  await withStores(["boards", "scenes", "files"], "readwrite", (store) => {
    store("boards").clear();
    store("scenes").clear();
    store("files").clear();
  });
  await pruneSitePictures([]);
  await announceBoardsChange();
};

export const pruneCanvasFiles = () =>
  Promise.all([
    pruneFiles(),
    getBoards().then((boards) => pruneSitePictures(boards.map(({ id }) => id))),
  ]).catch((cause) => console.error("Could not tidy canvas images.", cause));

const isShown = (element: StoredElement) => element.isDeleted !== true;

/** Sites on any board, whose screenshots must outlive their moodmarks. */
export const getCanvasSiteUrls = async () => {
  const urls = new Set<string>();
  for (const { elements } of await readScenes()) {
    for (const element of toKnownElements(elements).filter(isShown)) {
      const data = toCanvasItem({ ...element, width: Number(element.width) });
      if (data?.kind === "site") urls.add(data.url);
    }
  }
  return [...urls];
};
