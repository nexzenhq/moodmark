/**
 * Loading a board into Excalidraw and saving it back.
 *
 * Saves are merged, not overwritten: under the board's lock, the stored
 * elements are reconciled with ours by version, as Excalidraw's own
 * collaboration does. Two tabs on one board keep both tabs' work.
 */
import { reconcileElements, restoreElements } from "@excalidraw/excalidraw";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type {
  AppState,
  BinaryFileData,
  BinaryFiles,
} from "@excalidraw/excalidraw/types";
import { toKnownElements } from "@/lib/canvas/compat";
import {
  readScene,
  requestToPromise,
  sceneFileIds,
  withStores,
  type CanvasScene,
  type StoredElement,
} from "@/lib/canvas/db";
import {
  loadFiles,
  PLACEHOLDER_FILE_ID,
  saveNewFiles,
} from "@/lib/canvas/files";
import { toAdoptedData } from "@/lib/canvas/item-data";

/** How long a deleted element is remembered, so other tabs drop it too. */
const DELETED_KEEP_MS = 7 * 24 * 60 * 60 * 1000;

/** Not offered on a canvas, and unsafe from an imported file. */
const BLOCKED_TYPES = new Set(["iframe", "magicframe"]);

type RemoteElements = Parameters<typeof reconcileElements>[1];

/** One whose data was unusable: nothing to show. */
const isPlaceholder = (element: OrderedExcalidrawElement) =>
  element.type === "image" && element.fileId === PLACEHOLDER_FILE_ID;

/** Stored or imported elements, repaired by Excalidraw and checked by us. */
export const toSceneElements = (elements: readonly StoredElement[]) =>
  restoreElements(
    toKnownElements(elements).filter(
      ({ type }) => !BLOCKED_TYPES.has(type),
    ) as unknown as Parameters<typeof restoreElements>[0],
    null,
    { repairBindings: true },
  )
    .filter((element) => !isPlaceholder(element))
    .map((element) => {
      const customData = toAdoptedData(element);
      return customData ? { ...element, customData } : element;
    });

export type LoadedScene = {
  elements: OrderedExcalidrawElement[];
  files: BinaryFileData[];
  view: CanvasScene["view"];
  gridMode: boolean;
};

export const loadScene = async (boardId: string): Promise<LoadedScene> => {
  const scene = await readScene(boardId);
  return {
    elements: toSceneElements(scene?.elements ?? []),
    files: [...(scene ? await loadFiles(sceneFileIds([scene])) : [])],
    view: scene?.view,
    gridMode: scene?.gridMode === true,
  };
};

const isWorthKeeping = (element: OrderedExcalidrawElement, now: number) =>
  !element.isDeleted || now - element.updated < DELETED_KEEP_MS;

const withBoardLock = <T>(boardId: string, task: () => Promise<T>) =>
  navigator.locks.request(`moodmark-canvas-${boardId}`, task) as Promise<T>;

export type SceneSnapshot = {
  elements: readonly OrderedExcalidrawElement[];
  appState: AppState;
  files: BinaryFiles;
  /** Ids of the files known to be stored already. */
  savedFiles: Set<string>;
};

/**
 * Saves a board. Returns the merged elements when another tab's changes came
 * in with it, `null` when there was nothing new, and `"deleted"` when the
 * board is gone (deleted in another tab), in which case nothing is saved.
 */
export const saveScene = (
  boardId: string,
  { elements, appState, files, savedFiles }: SceneSnapshot,
) =>
  withBoardLock(boardId, async () => {
    const fileIds = elements.flatMap((element) =>
      element.type === "image" && element.fileId && !element.isDeleted
        ? [element.fileId]
        : [],
    );
    await saveNewFiles(fileIds, files, savedFiles);

    return withStores(["boards", "scenes"], "readwrite", async (store) => {
      const board = await requestToPromise<unknown>(
        store("boards").get(boardId),
      );
      if (!board) return "deleted" as const;
      const stored = await requestToPromise<CanvasScene | undefined>(
        store("scenes").get(boardId),
      );
      const merged = mergeElements(
        elements,
        toSceneElements(stored?.elements ?? []),
        appState,
      );
      const now = Date.now();
      const scene: CanvasScene = {
        id: boardId,
        elements: merged.filter((element) =>
          isWorthKeeping(element, now),
        ) as unknown as StoredElement[],
        view: {
          scrollX: appState.scrollX,
          scrollY: appState.scrollY,
          zoom: appState.zoom.value,
        },
        gridMode: appState.gridModeEnabled,
      };
      await requestToPromise(store("scenes").put(scene));

      const ours = new Map(elements.map((element) => [element.id, element]));
      const changed = merged.some((element) => {
        const own = ours.get(element.id);
        return (
          own?.version !== element.version ||
          own.versionNonce !== element.versionNonce
        );
      });
      return changed ? merged : null;
    });
  });

/** What another tab saved, with the images we don't have yet. */
export const readStoredScene = async (
  boardId: string,
  savedFiles: ReadonlySet<string>,
) => {
  const scene = await readScene(boardId);
  if (!scene) return null;
  const missing = [...sceneFileIds([scene])].filter(
    (id) => !savedFiles.has(id),
  );
  return {
    elements: toSceneElements(scene.elements),
    files: await loadFiles(missing),
  };
};

/** Synchronous, so nothing can be drawn between the merge and its use. */
export const mergeElements = (
  local: readonly OrderedExcalidrawElement[],
  stored: readonly OrderedExcalidrawElement[],
  appState: AppState,
) => reconcileElements(local, stored as unknown as RemoteElements, appState);
