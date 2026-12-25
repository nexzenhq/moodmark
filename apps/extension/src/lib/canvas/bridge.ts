/**
 * The only place that reaches past Excalidraw's documented API (pinned to
 * 0.18.1). The documented API has no undo, and no way to run a built-in
 * action such as "align left", which the nav needs to replace Excalidraw's
 * own toolbar.
 *
 * `registerAction` is public, and Excalidraw hands every action's `keyTest`
 * its app instance. An action that never handles a key receives it on one
 * synthetic key event. `connectBridge` then checks that everything used here
 * is really there; when it isn't, it returns `null` and the canvas shows
 * Excalidraw's own UI instead.
 */
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  createPlaceholderImage,
  PLACEHOLDER_FILE_ID,
} from "@/lib/canvas/files";

type Action = Parameters<ExcalidrawImperativeAPI["registerAction"]>[0];

/** Actions the nav and context bar run, by Excalidraw's own names. */
const REQUIRED_ACTIONS = [
  "undo",
  "redo",
  "changeStrokeColor",
  "changeBackgroundColor",
  "changeFillStyle",
  "changeStrokeWidth",
  "changeStrokeStyle",
  "changeSloppiness",
  "changeRoundness",
  "changeOpacity",
  "changeFontFamily",
  "changeFontSize",
  "changeTextAlign",
  "changeArrowType",
  "changeArrowhead",
  "alignLeft",
  "alignHorizontallyCentered",
  "alignRight",
  "alignTop",
  "alignVerticallyCentered",
  "alignBottom",
  "distributeHorizontally",
  "distributeVertically",
  "group",
  "ungroup",
] as const;

export type CanvasActionName = (typeof REQUIRED_ACTIONS)[number];

export type CanvasHistoryState = { canUndo: boolean; canRedo: boolean };

export type CanvasBridge = {
  run: (name: CanvasActionName, value?: unknown) => void;
  getHistory: () => CanvasHistoryState;
  /** Puts items in the right-click menus, replacing those put there before. */
  addMenuItems: (items: readonly CanvasMenuItem[]) => void;
  /** Adds text under the pointer, as one element. */
  pasteText: (text: string) => void;
  /** The topmost element at a scene point, as Excalidraw sees it. */
  getElementAt: (x: number, y: number) => ExcalidrawElement | null;
  /** The next change, with any not yet captured, is an undo step. */
  captureNextChange: () => void;
  /**
   * Takes over how items are shown: Excalidraw paints what `toView` makes of
   * an element, and leaves its own embed iframes and links out.
   */
  takeOverItems: (options: CanvasItemDisplay) => void;
  /** Steps into every move of a resize. */
  setResizeHandler: (handler: CanvasResizeHandler) => void;
};

export type CanvasItemDisplay = {
  isItem: (element: ExcalidrawElement) => boolean;
  /** Whether a click on an item's middle uses it. */
  isPlayer: (element: ExcalidrawElement) => boolean;
  onPlayerClick: (id: string) => void;
  toView: (element: ExcalidrawElement) => ExcalidrawElement;
};

/** After each move. `originals` are the elements as the drag began. */
export type CanvasResizeHandler = (
  originals: ResizeOriginals,
  handle: unknown,
  shiftKey: boolean,
) => void;

type ResizeOriginals = ReadonlyMap<string, ExcalidrawElement>;

/** What Excalidraw reads from the event while resizing. */
type ModifierKeys = Pick<
  KeyboardEvent,
  "shiftKey" | "altKey" | "ctrlKey" | "metaKey"
>;

type PointerDownState = {
  originalElements: ResizeOriginals;
  resize: { handleType: unknown };
};

/**
 * Excalidraw only shows labels it can translate, so the item has none; its
 * label and icon are in `context-menu.css`, by name.
 */
export type CanvasMenuItem = {
  name: string;
  /** Excalidraw's item it goes under; on top of the elements' menu if none. */
  after?: string;
  isShown?: () => boolean;
  onSelect: () => void;
};

type Internals = {
  actionManager: {
    actions: Record<string, unknown>;
    executeAction: (action: unknown, source: "ui", value: unknown) => void;
  };
  history: { isUndoStackEmpty: boolean; isRedoStackEmpty: boolean };
  getContextMenuItems?: (type: unknown) => unknown[];
  maybeHandleResize?: (state: PointerDownState, event: ModifierKeys) => unknown;
  addTextFromPaste?: (text: string, plain: boolean) => void;
  store?: unknown;
  renderer: { getRenderableElements: GetRenderableElements };
  imageCache: Map<string, unknown>;
  getElementLinkAtPosition: (
    ...args: unknown[]
  ) => ExcalidrawElement | undefined;
  getElementAtPosition: (x: number, y: number) => ExcalidrawElement | null;
  isIframeLikeElementCenter: (
    element: ExcalidrawElement | null,
    ...args: unknown[]
  ) => boolean;
  handleEmbeddableCenterClick: (element: ExcalidrawElement) => void;
  renderEmbeddables: () => unknown;
};

type Renderable = { visibleElements: readonly ExcalidrawElement[] };

type GetRenderableElements = ((options: unknown) => Renderable) & {
  clear: () => void;
};

/** Excalidraw's own methods, by owner, from before the bridge replaced them. */
const originals = new WeakMap<object, Record<string, unknown>>();

/**
 * Replaces one of Excalidraw's methods. An earlier session on the same
 * Excalidraw may have: what is wrapped is always the original.
 */
const replaceMethod = <Owner extends object, Name extends keyof Owner & string>(
  owner: Owner,
  name: Name,
  wrap: (original: Owner[Name]) => Owner[Name],
) => {
  const own = originals.get(owner) ?? {};
  originals.set(owner, own);
  own[name] ??= owner[name];
  owner[name] = wrap(own[name] as Owner[Name]);
};

const ITEM_METHODS = [
  "getElementAtPosition",
  "getElementLinkAtPosition",
  "isIframeLikeElementCenter",
  "handleEmbeddableCenterClick",
  "renderEmbeddables",
] as const;

const BRIDGE_ACTION = "moodmarkBridge";
/** A key no browser or Excalidraw shortcut uses. */
const BRIDGE_KEY = "F24";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

export const toInternals = (app: unknown): Internals | null => {
  if (!isRecord(app)) return null;
  const { actionManager, history } = app;
  if (!isRecord(actionManager) || !isRecord(history)) return null;
  const { actions, executeAction } = actionManager;
  if (!isRecord(actions) || typeof executeAction !== "function") return null;
  if (!REQUIRED_ACTIONS.every((name) => isRecord(actions[name]))) return null;
  if (
    typeof history.isUndoStackEmpty !== "boolean" ||
    typeof history.isRedoStackEmpty !== "boolean"
  )
    return null;
  const { renderer, imageCache } = app;
  if (
    !isRecord(renderer) ||
    typeof renderer.getRenderableElements !== "function" ||
    !(imageCache instanceof Map) ||
    !ITEM_METHODS.every((name) => typeof app[name] === "function")
  )
    return null;
  return app as unknown as Internals;
};

const findInternals = (
  api: ExcalidrawImperativeAPI,
  container: HTMLElement,
): Internals | null => {
  let app: unknown;
  const action: unknown = {
    name: BRIDGE_ACTION,
    label: "",
    trackEvent: false,
    perform: () => false,
    keyTest: (
      _event: unknown,
      _appState: unknown,
      _elements: unknown,
      instance: unknown,
    ) => {
      app = instance;
      return false;
    },
  };
  api.registerAction(action as Action);
  container.dispatchEvent(
    new KeyboardEvent("keydown", { key: BRIDGE_KEY, bubbles: true }),
  );
  return toInternals(app);
};

/** `container` is Excalidraw's own root, the `.excalidraw` element. */
export const connectBridge = (
  api: ExcalidrawImperativeAPI,
  container: HTMLElement,
): CanvasBridge | null => {
  const internals = findInternals(api, container);
  if (!internals) {
    console.error(
      "Excalidraw's internals changed; showing its own toolbar instead.",
    );
    return null;
  }
  const { actionManager, history } = internals;
  return {
    run: (name, value = null) =>
      actionManager.executeAction(actionManager.actions[name], "ui", value),
    getHistory: () => ({
      canUndo: !history.isUndoStackEmpty,
      canRedo: !history.isRedoStackEmpty,
    }),
    setResizeHandler: (onResize) => {
      if (typeof internals.maybeHandleResize !== "function") {
        console.error("Excalidraw's resizing changed.");
        return;
      }
      replaceMethod(
        internals,
        "maybeHandleResize",
        (resize) => (state, event) => {
          const resized = resize?.call(internals, state, event);
          if (resized)
            onResize(
              state.originalElements,
              state.resize.handleType,
              event.shiftKey,
            );
          return resized;
        },
      );
    },
    getElementAt: (x, y) => internals.getElementAtPosition(x, y),
    captureNextChange: () => {
      const { store } = internals;
      if (isRecord(store) && typeof store.shouldCaptureIncrement === "function")
        store.shouldCaptureIncrement();
      else console.error("Excalidraw's undo changed.");
    },
    takeOverItems: ({ isItem, isPlayer, onPlayerClick, toView }) => {
      const { renderer, imageCache } = internals;
      // What `toView` shows in place of an item.
      const image = createPlaceholderImage();
      imageCache.set(PLACEHOLDER_FILE_ID, { image });

      replaceMethod(renderer, "getRenderableElements", (getRenderable) => {
        // Excalidraw repaints when it gets another list.
        let from: Renderable | undefined;
        let shown: Renderable | undefined;
        const getShown = (options: unknown) => {
          const next = getRenderable(options);
          if (!shown || from !== next)
            shown = {
              ...next,
              visibleElements: next.visibleElements.map(toView),
            };
          from = next;
          return shown;
        };
        return Object.assign(getShown, { clear: () => getRenderable.clear() });
      });
      replaceMethod(
        internals,
        "getElementLinkAtPosition",
        (getLink) =>
          (...args) => {
            const element = getLink.apply(internals, args);
            return element && isItem(element) ? undefined : element;
          },
      );
      // Excalidraw uses an embed at a click on its middle. A page has to be
      // opened for that; a player works as it does there.
      replaceMethod(
        internals,
        "isIframeLikeElementCenter",
        (isCenter) =>
          (element, ...args) =>
            (!element || !isItem(element) || isPlayer(element)) &&
            isCenter.call(internals, element, ...args),
      );
      replaceMethod(
        internals,
        "handleEmbeddableCenterClick",
        (handleClick) => (element) =>
          isItem(element)
            ? onPlayerClick(element.id)
            : handleClick.call(internals, element),
      );
      internals.renderEmbeddables = () => null;
    },
    addMenuItems: (items) => {
      if (typeof internals.getContextMenuItems !== "function") {
        console.error("Excalidraw's right-click menu changed.");
        return;
      }
      const toAction = ({ name, isShown, onSelect }: CanvasMenuItem) => ({
        name,
        label: "",
        trackEvent: false,
        predicate: isShown,
        perform: () => {
          onSelect();
          return false;
        },
      });
      const top = items.filter(({ after }) => !after).map(toAction);
      replaceMethod(internals, "getContextMenuItems", (getItems) => (type) => {
        const menu = (getItems?.call(internals, type) ?? []).flatMap((own) => {
          const name = isRecord(own) ? own.name : undefined;
          const added = items.filter(({ after }) => after && after === name);
          return [own, ...added.map(toAction)];
        });
        // The elements' menu starts with a separator.
        return type === "element" ? [...top, ...menu] : menu;
      });
    },
    pasteText: (text) => internals.addTextFromPaste?.(text, true),
  };
};
