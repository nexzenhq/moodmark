/**
 * Starts an analysis from the edit view: in the live preview when it shows
 * the bookmark, else (or when that fails) in a hidden background tab.
 */
import { $editPreviewFrame } from "@/stores/analysis";
import {
  FRAME_ANALYZE,
  FRAME_ANALYZE_ACK,
  FRAME_ANALYZE_RESULT,
  sendAnalysisRequest,
  type AnalysisResponse,
  type FrameAnalyzeReply,
  type FrameAnalyzeRequest,
} from "./messages";

/** A preview not rendered by then isn't coming (narrow window, edited URL). */
const FRAME_APPEAR_MS = 600;
const FRAME_LOAD_TIMEOUT_MS = 15_000;
/** Time for the site's intro animations after it loads. */
const FRAME_SETTLE_MS = 1000;
/**
 * No reply this soon means the frame's content script isn't there (e.g.
 * Firefox, which lacks the `ancestorOrigins` check it needs). It loads with
 * the page and acks within milliseconds, so this only pads a busy frame.
 */
const ACK_TIMEOUT_MS = 1000;
const RESULT_TIMEOUT_MS = 60_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The preview iframe once it has loaded `url`, or null if it won't. */
const waitForLoadedPreview = (url: string) =>
  new Promise<HTMLIFrameElement | null>((resolve) => {
    let settled = false;
    let unsubscribe: (() => void) | undefined;
    const finish = (frame: HTMLIFrameElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(appearTimer);
      clearTimeout(loadTimer);
      unsubscribe?.();
      resolve(frame);
    };
    const appearTimer = setTimeout(() => {
      if ($editPreviewFrame.get()?.url !== url) finish(null);
    }, FRAME_APPEAR_MS);
    const loadTimer = setTimeout(() => finish(null), FRAME_LOAD_TIMEOUT_MS);
    unsubscribe = $editPreviewFrame.subscribe((state) => {
      if (state?.url === url && state.loaded) finish(state.frame);
    });
    if (settled) unsubscribe();
  });

/** Asks the preview's content script to run it; null when nothing answers. */
const analyzeInPreview = (frame: HTMLIFrameElement, bookmarkId: string) =>
  new Promise<AnalysisResponse | null>((resolve) => {
    const target = frame.contentWindow;
    if (!target) {
      resolve(null);
      return;
    }
    const requestId = crypto.randomUUID();
    let timer = setTimeout(() => finish(null), ACK_TIMEOUT_MS);
    const finish = (response: AnalysisResponse | null) => {
      clearTimeout(timer);
      window.removeEventListener("message", handleMessage);
      resolve(response);
    };
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== target) return;
      const reply = event.data as Partial<FrameAnalyzeReply> | null;
      if (!reply || reply.requestId !== requestId) return;
      if (reply.type === FRAME_ANALYZE_ACK) {
        clearTimeout(timer);
        timer = setTimeout(
          () => finish({ ok: false, error: "The analysis timed out." }),
          RESULT_TIMEOUT_MS,
        );
      } else if (reply.type === FRAME_ANALYZE_RESULT && reply.response) {
        finish(reply.response);
      }
    };
    window.addEventListener("message", handleMessage);
    const request: FrameAnalyzeRequest = {
      type: FRAME_ANALYZE,
      requestId,
      bookmarkId,
    };
    // The site may have redirected to another origin, so any origin may
    // receive it; it carries only the bookmark's id.
    target.postMessage(request, "*");
  });

export const runEditViewAnalysis = async (
  bookmarkId: string,
  bookmarkUrl: string,
): Promise<AnalysisResponse> => {
  const frame = await waitForLoadedPreview(bookmarkUrl);
  if (frame) {
    await sleep(FRAME_SETTLE_MS);
    const response = await analyzeInPreview(frame, bookmarkId);
    if (response?.ok) return response;
  }
  return sendAnalysisRequest({ type: "analysis:run-url", bookmarkId });
};
