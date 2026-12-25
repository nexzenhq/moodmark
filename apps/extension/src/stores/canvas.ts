import { atom, map } from "nanostores";
import type {
  CanvasController,
  CanvasSelection,
  CanvasStyle,
} from "@/lib/canvas/controller-types";
import { setCurrentBoardId } from "@/lib/canvas/boards";
import { getCanvasLive, setCanvasLivePreference } from "@/lib/preferences";
import type { CanvasBoard } from "@/types/canvas";

/** The open board's editor. `null` while none is loaded. */
export const $canvasController = atom<CanvasController | null>(null);

export const $canvasBoards = atom<CanvasBoard[]>([]);
export const $canvasBoardId = atom("");

export const setCanvasBoards = (boards: CanvasBoard[]) => {
  $canvasBoards.set(boards);
};
export const openCanvasBoard = (id: string) => {
  if ($canvasBoardId.get() === id) return;
  $canvasBoardId.set(id);
  setCurrentBoardId(id);
};
export const setCanvasController = (controller: CanvasController | null) => {
  $canvasController.set(controller);
};

/** The active Excalidraw tool, and whether it stays after one use. */
export const $canvasTool = atom("selection");
export const $canvasToolLocked = atom(false);
export const $canvasZoom = atom(1);
export const $canvasGrid = atom(false);
export const $canvasEmpty = atom(false);
export const $canvasHistory = map({ canUndo: false, canRedo: false });

const EMPTY_SELECTION: CanvasSelection = {
  ids: [],
  types: [],
  grouped: false,
  locked: false,
};
export const $canvasSelection = atom<CanvasSelection>(EMPTY_SELECTION);
export const $canvasStyle = atom<CanvasStyle | null>(null);

/**
 * Excalidraw reports a change on every pointer move. Values are only set
 * when they really differ, so the nav doesn't render during a drag.
 */
const setIfChanged = <T>(
  store: { get: () => T; set: (value: T) => void },
  value: T,
) => {
  if (JSON.stringify(store.get()) !== JSON.stringify(value)) store.set(value);
};

export type CanvasEditorState = {
  tool: string;
  toolLocked: boolean;
  zoom: number;
  grid: boolean;
  empty: boolean;
  history: { canUndo: boolean; canRedo: boolean };
  selection: CanvasSelection;
  style: CanvasStyle | null;
};

export const syncCanvasEditor = (state: CanvasEditorState) => {
  $canvasTool.set(state.tool);
  $canvasToolLocked.set(state.toolLocked);
  $canvasZoom.set(state.zoom);
  $canvasGrid.set(state.grid);
  $canvasEmpty.set(state.empty);
  setIfChanged($canvasHistory, state.history);
  setIfChanged($canvasSelection, state.selection);
  setIfChanged($canvasStyle, state.style);
};

export const resetCanvasEditor = () => {
  $canvasTool.set("selection");
  $canvasToolLocked.set(false);
  $canvasSelection.set(EMPTY_SELECTION);
  $canvasStyle.set(null);
  $canvasLiveIds.set([]);
  $canvasReloads.set({});
  $canvasInteractiveId.set("");
  $canvasPlayerHintId.set("");
};

/** Excalidraw's internals changed: it shows its own toolbar (see `bridge.ts`). */
export const $canvasNativeUi = atom(false);
export const setCanvasNativeUi = (shown: boolean) => {
  $canvasNativeUi.set(shown);
};

/** Live sites while visible, or screenshots that go live on hover. */
export const $canvasLive = atom(false);
export const setCanvasLive = (live: boolean) => {
  $canvasLive.set(live);
  void setCanvasLivePreference(live);
};

void getCanvasLive()
  .then((live) => $canvasLive.set(live))
  .catch((cause) => console.error("Could not load canvas options.", cause));

/** Items showing their live site, and the one being used, if any. */
export const $canvasLiveIds = atom<readonly string[]>([]);
export const $canvasInteractiveId = atom("");

export const setCanvasLiveIds = (ids: readonly string[]) => {
  setIfChanged($canvasLiveIds, ids);
};
/** The player whose middle is hovered: a click there uses it. */
export const $canvasPlayerHintId = atom("");
export const setCanvasPlayerHintId = (id: string) => {
  $canvasPlayerHintId.set(id);
};
export const setCanvasInteractiveId = (id: string) => {
  $canvasInteractiveId.set(id);
};

/** Sites reloaded so far. A new `frameKey` starts over with a new iframe. */
export type CanvasReload = { frameKey: number; loading: boolean };
export const $canvasReloads = map<Record<string, CanvasReload>>({});

export const setCanvasReload = (id: string, reload: Partial<CanvasReload>) => {
  const current = $canvasReloads.get()[id] ?? { frameKey: 0, loading: false };
  $canvasReloads.setKey(id, { ...current, ...reload });
};

export const $canvasTrayOpen = atom(false);
export const setCanvasTrayOpen = (open: boolean) => {
  $canvasTrayOpen.set(open);
};

/** Items to put on a new board once it is open. */
export type CanvasFill = {
  boardId: string;
  siteIds: string[];
  mediaIds: string[];
};

let pendingFill: CanvasFill | undefined;

export const requestCanvasFill = (fill: CanvasFill) => {
  pendingFill = fill;
};

/** Hands over a board's items once. */
export const takeCanvasFill = (boardId: string) => {
  if (pendingFill?.boardId !== boardId) return undefined;
  const fill = pendingFill;
  pendingFill = undefined;
  return fill;
};
