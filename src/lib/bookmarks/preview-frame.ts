/** The edit view's live preview iframe name; its content script looks for it. */
export const PREVIEW_FRAME_NAME = "moodmark-edit-preview";

/** A thin, semi-transparent page scrollbar for previewed and canvas sites. */
export const PREVIEW_FRAME_CSS = `:root:root {
	scrollbar-width: thin !important;
	scrollbar-color: rgba(209, 207, 192, 0.35) transparent !important;
}`;

/** A live site's iframe on a canvas. */
export const CANVAS_FRAME_NAME = "moodmark-canvas-site";

/** Posted by a canvas site when Escape is pressed in it: stop using it. */
export const CANVAS_EXIT_MESSAGE = "moodmark:canvas-exit";

/** Posted to a canvas site: reload past the cache. It answers with the ack. */
export const CANVAS_RELOAD_MESSAGE = "moodmark:canvas-reload";
export const CANVAS_RELOAD_ACK = "moodmark:canvas-reload-ack";

/** Posted by a canvas site when the reload shortcut is pressed in it. */
export const CANVAS_RELOAD_REQUEST = "moodmark:canvas-reload-request";

/** Cmd+Shift+R, or Ctrl+Shift+R elsewhere than on a Mac. */
export const isReloadSiteShortcut = (event: KeyboardEvent, isMac: boolean) =>
  event.shiftKey &&
  !event.altKey &&
  (isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) &&
  event.key.toLowerCase() === "r";
