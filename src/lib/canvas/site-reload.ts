/**
 * Reloads the page in a live site's iframe past the browser's cache. Only
 * the site's own content script can (`preview-frame.content.ts`).
 */
import {
  CANVAS_RELOAD_ACK,
  CANVAS_RELOAD_MESSAGE,
} from "@/lib/bookmarks/preview-frame";

/** An error page, or a site loaded before an extension update, never answers. */
const ACK_TIMEOUT_MS = 500;

/** Whether the site is reloading itself. */
export const requestFrameReload = (frame: HTMLIFrameElement) =>
  new Promise<boolean>((resolve) => {
    const finish = (acknowledged: boolean) => {
      clearTimeout(timer);
      window.removeEventListener("message", handleMessage);
      resolve(acknowledged);
    };
    const handleMessage = ({ data, source }: MessageEvent<unknown>) => {
      if (data === CANVAS_RELOAD_ACK && source === frame.contentWindow)
        finish(true);
    };
    const timer = setTimeout(() => finish(false), ACK_TIMEOUT_MS);
    window.addEventListener("message", handleMessage);
    // Any origin: the site may have moved to another, and this holds nothing.
    frame.contentWindow?.postMessage(CANVAS_RELOAD_MESSAGE, "*");
  });
