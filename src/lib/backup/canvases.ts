/** Canvas boards in a backup file. Their image bytes travel separately. */
import {
  CANVAS_FILE_ID_PATTERN,
  readFile,
  readScenes,
  sceneFileIds,
  withStores,
  writeFile,
  requestToPromise,
  type CanvasScene,
  type StoredElement,
} from "@/lib/canvas/db";
import {
  announceBoardsChange,
  getBoards,
  toCanvasBoard,
} from "@/lib/canvas/boards";
import type { CanvasBoard } from "@/types/canvas";
import { base64ToBlob } from "./base64";

export type CanvasExport = { board: CanvasBoard; scene: CanvasScene };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isShown = (element: StoredElement) => element.isDeleted !== true;

/** Every board with what is on it now; deleted elements stay behind. */
export const getCanvasExports = async (): Promise<CanvasExport[]> => {
  const [boards, scenes] = await Promise.all([getBoards(), readScenes()]);
  const byId = new Map(scenes.map((scene) => [scene.id, scene]));
  return boards.map((board) => {
    const scene = byId.get(board.id) ?? { id: board.id, elements: [] };
    return {
      board,
      scene: { ...scene, elements: scene.elements.filter(isShown) },
    };
  });
};

/** The images the boards show, read one at a time. */
export async function* readCanvasFiles(canvases: readonly CanvasExport[]) {
  for (const id of sceneFileIds(canvases.map(({ scene }) => scene))) {
    const file = await readFile(id);
    if (file) yield file;
  }
}

const toStoredElement = (value: unknown): StoredElement[] =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.type === "string"
    ? [value as StoredElement]
    : [];

const toView = (value: unknown): CanvasScene["view"] => {
  if (!isRecord(value)) return undefined;
  const { scrollX, scrollY, zoom } = value;
  const numbers = [scrollX, scrollY, zoom];
  if (!numbers.every(Number.isFinite) || Number(zoom) <= 0) return undefined;
  return {
    scrollX: Number(scrollX),
    scrollY: Number(scrollY),
    zoom: Number(zoom),
  };
};

/**
 * Clean boards from a backup file. The elements themselves are repaired and
 * checked by Excalidraw and `toSceneElements` whenever a board is opened.
 */
export const parseCanvases = (value: unknown) => {
  const canvases: CanvasExport[] = [];
  let broken = 0;
  for (const entry of Array.isArray(value) ? value : []) {
    const board = isRecord(entry) ? toCanvasBoard(entry.board) : null;
    const scene = isRecord(entry) ? entry.scene : undefined;
    if (!board || !isRecord(scene) || !Array.isArray(scene.elements)) {
      broken += 1;
      continue;
    }
    if (canvases.some((canvas) => canvas.board.id === board.id)) {
      broken += 1;
      continue;
    }
    canvases.push({
      board,
      scene: {
        id: board.id,
        elements: scene.elements.flatMap(toStoredElement),
        view: toView(scene.view),
        gridMode: scene.gridMode === true,
      },
    });
  }
  return { canvases, broken };
};

/** Adds the selected boards we don't have, with their images. */
export const importCanvases = async (
  canvases: readonly CanvasExport[],
  files: Record<string, string>,
  selectedIds: ReadonlySet<string>,
) => {
  const existing = new Set((await getBoards()).map(({ id }) => id));
  const wanted = canvases.filter(
    ({ board }) => selectedIds.has(board.id) && !existing.has(board.id),
  );
  for (const id of sceneFileIds(wanted.map(({ scene }) => scene))) {
    const bytes = files[id];
    if (!bytes || !CANVAS_FILE_ID_PATTERN.test(id)) continue;
    try {
      // A stored image is never replaced: boards we have may show it.
      if (!(await readFile(id))) await writeFile(id, base64ToBlob(bytes));
    } catch (cause) {
      console.warn("Skipped a canvas image that could not be read.", cause);
    }
  }
  let imported = 0;
  await withStores(["boards", "scenes"], "readwrite", async (store) => {
    for (const { board, scene } of wanted) {
      // Re-checked here: another tab may have imported it meanwhile.
      if (await requestToPromise(store("boards").get(board.id))) continue;
      store("boards").put(board);
      store("scenes").put(scene);
      imported += 1;
    }
  });
  if (imported > 0) await announceBoardsChange();
  return imported;
};
