/**
 * Decides when a board preview iframe starts loading.
 *
 * Every loaded site is a separate renderer process that stays alive for the
 * rest of the session, so the cheapest preview is the one that never loads.
 * Native `loading="lazy"` starts sites several screens ahead and loads
 * everything a fast scroll passes over. This loader instead waits until a
 * preview has stayed near the viewport for a moment, and starts only a few
 * sites at a time.
 *
 * A preview is never unloaded once it has started. Previews far from the
 * viewport are "parked" instead: the page stays loaded, with its state and
 * size, but the browser stops rendering it, which roughly halves the CPU the
 * off-screen sites use. See the parked rules in `iframe-styles.css`.
 *
 * The loader only sets `src` and the `data-parked` attribute; sizes and the
 * scale hack stay in CSS. It reports each preview's status so the card can
 * show a loading or error cover over the iframe.
 */

const SCROLL_ROOT_SELECTOR = "[data-slot='scroll-area-viewport']";
/** How far outside the scroll viewport a preview may start loading. */
const NEAR_VIEWPORT_MARGIN = "50% 0px";
/**
 * Previews further away than this are parked. Wider than the loading margin,
 * so a preview is rendering again well before it scrolls into view.
 */
const PARK_BEYOND_MARGIN = "150% 0px";
const PARKED_ATTRIBUTE = "data-parked";
/** A preview must stay near the viewport this long, so fast scrolls skip it. */
const DWELL_MS = 200;
const MAX_CONCURRENT_LOADS = 4;
/**
 * Frees a load slot when a site never fires `load`, and reports the preview
 * as failed. Cross-origin frames report nothing else: a refused or broken
 * site still fires `load` with the browser's own error page.
 */
const LOAD_TIMEOUT_MS = 12000;

type PreviewState =
  | "idle"
  | "dwelling"
  | "queued"
  | "loading"
  /** No `load` in time. Still listening, in case the site arrives late. */
  | "timedOut"
  | "loaded";

/** What the card shows: everything before a load or timeout is "loading". */
export type PreviewStatus = "loading" | "loaded" | "error";

type Preview = {
  iframe: HTMLIFrameElement;
  url: string;
  state: PreviewState;
  near: boolean;
  onStatus?: (status: PreviewStatus) => void;
  timer?: ReturnType<typeof setTimeout>;
  handleLoad?: () => void;
};

const previews = new Map<Element, Preview>();
type RootObservers = {
  near: IntersectionObserver;
  park: IntersectionObserver;
};

const observers = new Map<Element | null, RootObservers>();
const queue: Preview[] = [];
let activeLoads = 0;

const clearTimer = (preview: Preview) => {
  if (preview.timer == null) return;
  clearTimeout(preview.timer);
  preview.timer = undefined;
};

const removeFromQueue = (preview: Preview) => {
  const index = queue.indexOf(preview);
  if (index !== -1) queue.splice(index, 1);
};

const stopListening = (preview: Preview) => {
  if (!preview.handleLoad) return;
  preview.iframe.removeEventListener("load", preview.handleLoad);
  preview.handleLoad = undefined;
};

const markLoaded = (preview: Preview) => {
  stopListening(preview);
  preview.state = "loaded";
  preview.onStatus?.("loaded");
};

/** Frees the load slot. A timed-out preview keeps listening for `load`. */
const finishLoad = (preview: Preview, timedOut = false) => {
  if (preview.state !== "loading") return;
  clearTimer(preview);
  activeLoads -= 1;
  if (timedOut) {
    preview.state = "timedOut";
    preview.onStatus?.("error");
  } else {
    markLoaded(preview);
  }
  startQueuedLoads();
};

const handleLoad = (preview: Preview) => {
  if (preview.state === "loading") finishLoad(preview);
  else if (preview.state === "timedOut") markLoaded(preview);
};

const startLoad = (preview: Preview) => {
  preview.state = "loading";
  activeLoads += 1;
  preview.handleLoad = () => handleLoad(preview);
  preview.iframe.addEventListener("load", preview.handleLoad);
  preview.timer = setTimeout(() => finishLoad(preview, true), LOAD_TIMEOUT_MS);
  // Setting the same URL again (a retry) navigates again.
  preview.iframe.src = preview.url;
};

const enqueue = (preview: Preview) => {
  preview.state = "queued";
  queue.push(preview);
  startQueuedLoads();
};

const startQueuedLoads = () => {
  // No new sites while the tab is in the background; resume when it returns.
  if (document.hidden) return;
  while (activeLoads < MAX_CONCURRENT_LOADS) {
    // Newest first: the latest arrivals are where the user is looking now.
    const preview = queue.pop();
    if (!preview) return;
    startLoad(preview);
  }
};

const handleNearChange = (preview: Preview, near: boolean) => {
  preview.near = near;

  if (near && preview.state === "idle") {
    preview.state = "dwelling";
    preview.timer = setTimeout(() => {
      preview.timer = undefined;
      enqueue(preview);
    }, DWELL_MS);
    return;
  }

  if (near) return;

  if (preview.state === "dwelling") {
    clearTimer(preview);
    preview.state = "idle";
    return;
  }

  if (preview.state === "queued") {
    removeFromQueue(preview);
    preview.state = "idle";
  }
};

const handleIntersections = (entries: IntersectionObserverEntry[]) => {
  for (const entry of entries) {
    const preview = previews.get(entry.target);
    if (preview) handleNearChange(preview, entry.isIntersecting);
  }
};

const handleParkIntersections = (entries: IntersectionObserverEntry[]) => {
  for (const entry of entries) {
    // A zero-size target is not rendered: the board is hidden because
    // another page is open (the scroll root is shared, so it stays sized).
    // Leaving those previews as they are lets the board come back without
    // a blank flash.
    if (entry.boundingClientRect.height === 0) continue;
    entry.target.toggleAttribute(PARKED_ATTRIBUTE, !entry.isIntersecting);
  }
};

const getObservers = (root: Element | null) => {
  const existing = observers.get(root);
  if (existing) return existing;

  if (observers.size === 0) {
    document.addEventListener("visibilitychange", startQueuedLoads);
  }

  const created: RootObservers = {
    near: new IntersectionObserver(handleIntersections, {
      root,
      rootMargin: NEAR_VIEWPORT_MARGIN,
    }),
    park: new IntersectionObserver(handleParkIntersections, {
      root,
      rootMargin: PARK_BEYOND_MARGIN,
    }),
  };
  observers.set(root, created);
  return created;
};

// Previews are keyed by the clipping frame: the iframe itself is scaled and offset.
const getTarget = (iframe: HTMLIFrameElement) => iframe.parentElement ?? iframe;

/**
 * Loads `url` into `iframe` once its frame is near the viewport, and calls
 * `onStatus` when it loads or times out. Returns a cleanup that stops
 * tracking the preview; `onStatus` is never called after it.
 *
 * Pass `alreadyLoaded` for an iframe that has already loaded `url` (a site
 * loaded on hover when the board switches to live mode): it is kept as it is
 * and reported loaded right away.
 */
export const observePreview = (
  iframe: HTMLIFrameElement,
  url: string,
  onStatus?: (status: PreviewStatus) => void,
  alreadyLoaded = false,
) => {
  const target = getTarget(iframe);
  const { near, park } = getObservers(iframe.closest(SCROLL_ROOT_SELECTOR));
  const preview: Preview = {
    iframe,
    url,
    state: alreadyLoaded ? "loaded" : "idle",
    near: false,
    onStatus,
  };

  previews.set(target, preview);
  near.observe(target);
  park.observe(target);
  if (alreadyLoaded) onStatus?.("loaded");

  return () => {
    preview.onStatus = undefined;
    near.unobserve(target);
    park.unobserve(target);
    target.removeAttribute(PARKED_ATTRIBUTE);
    previews.delete(target);
    removeFromQueue(preview);
    if (preview.state === "loading") {
      finishLoad(preview);
      return;
    }
    clearTimer(preview);
    stopListening(preview);
  };
};

/**
 * Loads a timed-out preview again. It waits its turn in the load queue like
 * any other preview, reporting "loading" meanwhile.
 */
export const retryPreview = (iframe: HTMLIFrameElement) => {
  const preview = previews.get(getTarget(iframe));
  if (preview?.state !== "timedOut") return;
  stopListening(preview);
  preview.onStatus?.("loading");
  enqueue(preview);
};
