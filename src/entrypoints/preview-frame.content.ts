import {
  FRAME_ANALYZE_ACK,
  FRAME_ANALYZE_RESULT,
  isFrameAnalyzeRequest,
  sendAnalysisRequest,
  type FrameAnalyzeReply,
} from "@/lib/analysis/messages";
import { hardReload } from "@/lib/bookmarks/hard-reload";
import {
  CANVAS_EXIT_MESSAGE,
  CANVAS_FRAME_NAME,
  CANVAS_RELOAD_ACK,
  CANVAS_RELOAD_MESSAGE,
  CANVAS_RELOAD_REQUEST,
  isReloadSiteShortcut,
  PREVIEW_FRAME_CSS,
  PREVIEW_FRAME_NAME,
} from "@/lib/bookmarks/preview-frame";
import { isMac } from "@/lib/platform";

/**
 * Thins the scrollbar of sites in the edit view's live preview and on a
 * canvas. Passes the preview's design analysis requests on. Also lets Escape leave a live
 * site on a canvas, and reloads one when asked. Extension pages can't inject
 * into their own iframes without the webNavigation permission, so this runs
 * in every frame and returns at once unless it is one of those: a named
 * iframe, directly inside this extension's page.
 */
export default defineContentScript({
  matches: ["<all_urls>"],
  allFrames: true,
  runAt: "document_start",
  main() {
    if (window.top === window) return;
    const isPreview = window.name === PREVIEW_FRAME_NAME;
    const isCanvasSite = window.name === CANVAS_FRAME_NAME;
    if (!isPreview && !isCanvasSite) return;
    const extensionOrigin = new URL(browser.runtime.getURL("/")).origin;
    // Firefox has no `ancestorOrigins`; the target origin below still keeps
    // the message from reaching anyone else.
    const parentOrigin = location.ancestorOrigins?.[0];
    if (parentOrigin !== undefined && parentOrigin !== extensionOrigin) return;

    const style = document.createElement("style");
    style.textContent = PREVIEW_FRAME_CSS;
    document.documentElement.append(style);

    if (isCanvasSite) {
      // Keys pressed in a site never reach the canvas, so it is told.
      window.addEventListener(
        "keydown",
        (event) => {
          if (!event.isTrusted || !isReloadSiteShortcut(event, isMac)) return;
          // The browser would reload all of Moodmark.
          event.preventDefault();
          event.stopImmediatePropagation();
          if (!event.repeat)
            window.parent.postMessage(CANVAS_RELOAD_REQUEST, extensionOrigin);
        },
        true,
      );
      window.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        window.parent.postMessage(CANVAS_EXIT_MESSAGE, extensionOrigin);
      });
      let reloading = false;
      window.addEventListener("message", (event) => {
        if (event.source !== window.parent || event.origin !== extensionOrigin)
          return;
        if (event.data !== CANVAS_RELOAD_MESSAGE) return;
        window.parent.postMessage(CANVAS_RELOAD_ACK, extensionOrigin);
        if (reloading) return;
        reloading = true;
        void hardReload();
      });
      return;
    }
    if (parentOrigin === undefined) return;

    const reply = (message: FrameAnalyzeReply) =>
      window.parent.postMessage(message, extensionOrigin);

    // Only the edit view can ask: the site's own scripts can't fake the
    // parent window or the extension's origin.
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent || event.origin !== extensionOrigin)
        return;
      if (!isFrameAnalyzeRequest(event.data)) return;
      const { requestId, bookmarkId } = event.data;
      reply({ type: FRAME_ANALYZE_ACK, requestId });
      void sendAnalysisRequest({
        type: "analysis:run-frame",
        bookmarkId,
      }).then((response) =>
        reply({ type: FRAME_ANALYZE_RESULT, requestId, response }),
      );
    });
  },
});
