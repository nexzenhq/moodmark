/**
 * Messages that start an analysis. The background runs every analysis, so
 * it outlives the popup that asked for it.
 */

export type AnalysisRequest =
  /** From the popup after a save: read the live tab. */
  | { type: "analysis:run-tab"; bookmarkId: string; tabId: number }
  /** From the edit preview's content script: read that frame. */
  | { type: "analysis:run-frame"; bookmarkId: string }
  /** Fallback: load the bookmark in a hidden tab and read it. */
  | { type: "analysis:run-url"; bookmarkId: string };

export type AnalysisResponse = { ok: true } | { ok: false; error: string };

export const isAnalysisRequest = (value: unknown): value is AnalysisRequest => {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  if (typeof message.bookmarkId !== "string" || !message.bookmarkId)
    return false;
  if (message.type === "analysis:run-tab")
    return typeof message.tabId === "number";
  return (
    message.type === "analysis:run-frame" || message.type === "analysis:run-url"
  );
};

export const sendAnalysisRequest = async (
  request: AnalysisRequest,
): Promise<AnalysisResponse> => {
  try {
    const response = (await browser.runtime.sendMessage(request)) as
      | AnalysisResponse
      | undefined;
    return response ?? { ok: false, error: "No response from Moodmark." };
  } catch (cause) {
    return { ok: false, error: String(cause) };
  }
};

/**
 * The edit view and its preview frame talk with `postMessage`; the frame's
 * content script passes the request on to the background.
 */
export const FRAME_ANALYZE = "moodmark:analyze";
export const FRAME_ANALYZE_ACK = "moodmark:analyze-ack";
export const FRAME_ANALYZE_RESULT = "moodmark:analyze-result";

export type FrameAnalyzeRequest = {
  type: typeof FRAME_ANALYZE;
  requestId: string;
  bookmarkId: string;
};

export type FrameAnalyzeReply =
  | { type: typeof FRAME_ANALYZE_ACK; requestId: string }
  | {
      type: typeof FRAME_ANALYZE_RESULT;
      requestId: string;
      response: AnalysisResponse;
    };

export const isFrameAnalyzeRequest = (
  value: unknown,
): value is FrameAnalyzeRequest => {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    message.type === FRAME_ANALYZE &&
    typeof message.requestId === "string" &&
    typeof message.bookmarkId === "string"
  );
};
