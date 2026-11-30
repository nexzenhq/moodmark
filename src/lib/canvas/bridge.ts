/**
 * The only place that reaches past Excalidraw's documented API (pinned to
 * 0.18.1). The documented API has no undo, and no way to run a built-in
 * action such as "send to back", which the nav needs to replace Excalidraw's
 * own toolbar.
 *
 * `registerAction` is public, and Excalidraw hands every action's `keyTest`
 * its app instance. An action that never handles a key receives it on one
 * synthetic key event. `connectBridge` then checks that everything used here
 * is really there; when it isn't, it returns `null` and the canvas shows
 * Excalidraw's own UI instead.
 */
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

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
	"sendToBack",
	"sendBackward",
	"bringForward",
	"bringToFront",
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
	"duplicateSelection",
	"deleteSelectedElements",
] as const;

export type CanvasActionName = (typeof REQUIRED_ACTIONS)[number];

export type CanvasHistoryState = { canUndo: boolean; canRedo: boolean };

export type CanvasBridge = {
	run: (name: CanvasActionName, value?: unknown) => void;
	getHistory: () => CanvasHistoryState;
};

type Internals = {
	actionManager: {
		actions: Record<string, unknown>;
		executeAction: (action: unknown, source: "ui", value: unknown) => void;
	};
	history: { isUndoStackEmpty: boolean; isRedoStackEmpty: boolean };
};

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
	};
};
