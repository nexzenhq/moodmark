/**
 * Takes the screenshots that preview mode shows, from the board itself.
 *
 * Whenever a site has loaded live in a card (live mode, or a hover in
 * preview mode), it becomes a candidate. Once it has settled and its top is
 * on screen with nothing over it, the moodmarks tab is captured with
 * `tabs.captureVisibleTab` and the site's box is cropped out, so the shot is
 * exactly what that layout shows. One capture serves every candidate on
 * screen. Shots are saved as WebP (see `site-shots.ts`).
 *
 * A site taller than the window, or partly under the nav, is captured down
 * to where it stops being visible. That partial shot is replaced once more
 * of it has been on screen.
 */
import { $boardLayout, type BoardLayout } from "@/stores/board";
import { getStoredCoverage, saveSiteShot } from "./site-shots";

/** Time for a site to finish its intro animations and for the fade-in to end. */
const SETTLE_MS = 1500;
/** Capture only once scrolling has stopped this long. */
const SCROLL_IDLE_MS = 500;
/** Chrome allows two captures a second per extension. */
const MIN_CAPTURE_GAP_MS = 1000;
/** Shots are stored at most this wide, and at most 1.5x the shown size. */
const MAX_SHOT_WIDTH = 1600;
const MAX_SHOT_PIXEL_RATIO = 1.5;
const WEBP_QUALITY = 0.75;
/** The iframe's border in CSS pixels before scaling (see `iframe-styles.css`). */
const SITE_BORDER_PX = 2;
/** Less of the site than this is not worth a shot. */
const MIN_COVERAGE = 0.5;
/** A new shot must show at least this much more of the site to replace one. */
const MIN_COVERAGE_GAIN = 0.02;
/** Rows sampled down the site when looking for where it stops being visible. */
const VISIBILITY_ROWS = 24;

type Candidate = {
  iframe: HTMLIFrameElement;
  url: string;
  readyAt: number;
};

type Crop = {
  candidate: Candidate;
  layout: BoardLayout;
  rect: DOMRect;
  /** Visible height of the site's box from its top, in CSS pixels. */
  visibleHeight: number;
  coverage: number;
  inset: number;
  /** The site's layout width: the iframe's content box, before scaling. */
  siteWidth: number;
};

const candidates = new Map<HTMLIFrameElement, Candidate>();
let timer: ReturnType<typeof setTimeout> | undefined;
let running = false;
let lastCaptureAt = 0;
let listening = false;

const schedule = (delay: number) => {
  if (timer != null) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = undefined;
    void run();
  }, delay);
};

/**
 * Sites relayout when the window or layout changes: let them settle again.
 * A stored shot of a different width counts as missing (`getStoredCoverage`).
 */
const resettle = () => {
  const readyAt = Date.now() + SETTLE_MS;
  for (const candidate of candidates.values()) candidate.readyAt = readyAt;
  schedule(SETTLE_MS);
};

const handleScroll = () => schedule(SCROLL_IDLE_MS);

const handleVisibilityChange = () => {
  if (!document.hidden) schedule(SCROLL_IDLE_MS);
};

const startListening = () => {
  if (listening) return;
  listening = true;
  document.addEventListener("scroll", handleScroll, {
    capture: true,
    passive: true,
  });
  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("resize", resettle);
  $boardLayout.listen(resettle);
};

const showsIframe = (iframe: HTMLIFrameElement, rect: DOMRect, y: number) =>
  [0.02, 0.5, 0.98].every(
    (fx) =>
      document.elementFromPoint(rect.left + rect.width * fx, y) === iframe,
  );

/**
 * How far down from its top the site's box is on screen with nothing over
 * it (menus, the nav, toasts, dialogs), in CSS pixels. Zero unless the whole
 * top edge is visible.
 */
const getVisibleHeight = (iframe: HTMLIFrameElement, rect: DOMRect) => {
  if (rect.width === 0 || rect.height === 0) return 0;
  if (rect.top < 0 || rect.left < 0 || rect.right > window.innerWidth) {
    return 0;
  }

  const bottom = Math.min(rect.bottom, window.innerHeight);
  const edge = 2;
  let visibleBottom = rect.top;
  for (let row = 0; row <= VISIBILITY_ROWS; row++) {
    const y =
      rect.top +
      edge +
      ((bottom - rect.top - edge * 2) * row) / VISIBILITY_ROWS;
    if (!showsIframe(iframe, rect, y)) break;
    visibleBottom = row === VISIBILITY_ROWS ? bottom : y;
  }
  return visibleBottom - rect.top;
};

/** How much of the site the layout's stored shot covers, at its current width. */
const getBestCoverage = (candidate: Candidate, layout: BoardLayout) =>
  getStoredCoverage(candidate.url, layout, candidate.iframe.clientWidth);

const getCrops = (due: Candidate[], layout: BoardLayout) =>
  due.flatMap((candidate): Crop[] => {
    const { iframe } = candidate;
    if (!iframe.isConnected) return [];
    const rect = iframe.getBoundingClientRect();
    const visibleHeight = getVisibleHeight(iframe, rect);
    // Hidden behind another page: an empty box would count as fully shown.
    if (visibleHeight === 0) return [];
    const coverage =
      visibleHeight >= rect.height - 1 ? 1 : visibleHeight / rect.height;
    if (coverage < MIN_COVERAGE) return [];
    if (coverage < getBestCoverage(candidate, layout) + MIN_COVERAGE_GAIN) {
      return [];
    }
    const scale =
      Number.parseFloat(
        getComputedStyle(iframe).getPropertyValue("--site-scale"),
      ) || 1;
    return [
      {
        candidate,
        layout,
        rect,
        visibleHeight,
        coverage,
        inset: SITE_BORDER_PX * scale,
        siteWidth: iframe.clientWidth,
      },
    ];
  });

const sameRect = (left: DOMRect, right: DOMRect) =>
  Math.abs(left.top - right.top) < 1 &&
  Math.abs(left.left - right.left) < 1 &&
  Math.abs(left.width - right.width) < 1;

export const encode = async (canvas: OffscreenCanvas) => {
  const webp = await canvas.convertToBlob({
    type: "image/webp",
    quality: WEBP_QUALITY,
  });
  if (webp.type === "image/webp") return webp;
  // Firefox can't encode WebP; JPEG is the next smallest.
  return canvas.convertToBlob({ type: "image/jpeg", quality: WEBP_QUALITY });
};

const cropShot = async (image: ImageBitmap, crop: Crop, ratio: number) => {
  const { rect, inset, visibleHeight, coverage } = crop;
  // The bottom border is only in the shot when all of the site is.
  const cssHeight = visibleHeight - inset - (coverage === 1 ? inset : 0);
  const sourceX = (rect.left + inset) * ratio;
  const sourceY = (rect.top + inset) * ratio;
  const sourceWidth = (rect.width - inset * 2) * ratio;
  const sourceHeight = cssHeight * ratio;
  const cssWidth = rect.width - inset * 2;
  const width = Math.round(
    Math.min(sourceWidth, cssWidth * MAX_SHOT_PIXEL_RATIO, MAX_SHOT_WIDTH),
  );
  const height = Math.round((sourceHeight / sourceWidth) * width);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas context.");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  );
  return encode(canvas);
};

export const captureTab = async () => {
  const tab = await browser.tabs.getCurrent();
  if (!tab?.active || tab.windowId == null) return null;
  const dataUrl = await browser.tabs.captureVisibleTab(tab.windowId, {
    format: "png",
  });
  return createImageBitmap(await (await fetch(dataUrl)).blob());
};

const getWaiting = (layout: BoardLayout) =>
  [...candidates.values()].filter(
    (candidate) => getBestCoverage(candidate, layout) < 1,
  );

/**
 * Captures every due candidate that is on screen. Returns how long to wait
 * before trying again, or nothing to wait for the next scroll or load.
 */
const captureDue = async (): Promise<number | undefined> => {
  const now = Date.now();
  const layout = $boardLayout.get();
  const waiting = getWaiting(layout);
  const due = waiting.filter((candidate) => candidate.readyAt <= now);
  const settling = waiting.filter((candidate) => candidate.readyAt > now);
  const nextSettle =
    settling.length > 0
      ? Math.min(...settling.map((candidate) => candidate.readyAt)) - now
      : undefined;
  if (due.length === 0) return nextSettle;

  const sinceLast = now - lastCaptureAt;
  if (sinceLast < MIN_CAPTURE_GAP_MS) return MIN_CAPTURE_GAP_MS - sinceLast;

  // Off-screen or covered candidates wait for the next scroll.
  const crops = getCrops(due, layout);
  if (crops.length === 0) return nextSettle;

  lastCaptureAt = now;
  const image = await captureTab();
  if (!image) return undefined;
  try {
    // The board must not have moved while the tab was captured.
    const ratio = image.width / window.innerWidth;
    const steady = crops.filter(
      ({ candidate, rect }) =>
        candidate.iframe.isConnected &&
        $boardLayout.get() === layout &&
        sameRect(rect, candidate.iframe.getBoundingClientRect()),
    );
    for (const crop of steady) {
      const blob = await cropShot(image, crop, ratio);
      await saveSiteShot(
        crop.candidate.url,
        layout,
        blob,
        crop.coverage,
        crop.siteWidth,
      );
    }
    // Anything that moved gets another try.
    if (steady.length < crops.length) return SCROLL_IDLE_MS;
    return nextSettle;
  } finally {
    image.close();
  }
};

let rerun = false;

const run = async () => {
  if (running) {
    rerun = true;
    return;
  }
  if (document.hidden) return;

  running = true;
  let retryIn: number | undefined;
  try {
    retryIn = await captureDue();
  } catch (cause) {
    console.error("Could not capture site screenshots.", cause);
  } finally {
    running = false;
  }

  if (rerun) {
    rerun = false;
    schedule(0);
    return;
  }
  if (retryIn != null) schedule(retryIn);
};

/**
 * Marks a site that has just loaded live in `iframe` as ready to be
 * screenshotted. Returns a cleanup for when the iframe unloads.
 */
export const trackLiveSite = (iframe: HTMLIFrameElement, url: string) => {
  startListening();
  candidates.set(iframe, {
    iframe,
    url,
    readyAt: Date.now() + SETTLE_MS,
  });
  schedule(SETTLE_MS);

  return () => {
    if (candidates.get(iframe)?.url === url) candidates.delete(iframe);
  };
};
