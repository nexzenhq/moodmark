/**
 * Takes the pictures in `site-pictures.ts`. The tab is captured as it looks,
 * and each site's box is cut out of it. Whatever was over the site (drawings,
 * the nav, another site) is erased from the cut-out rather than hidden for
 * the capture, so nothing ever flickers. What was under it is
 * filled in from the pixels beside it, else from the previous picture.
 */
import { captureTab, encode } from "@/lib/bookmarks/site-shot-capture";
import { getSitePicture, saveSitePicture } from "@/lib/canvas/site-pictures";
import type { Underlay } from "@/lib/canvas/underlay";
import type { CanvasSiteData } from "@/types/canvas";

/** Chrome allows two captures a second per extension. */
const MIN_CAPTURE_GAP_MS = 600;
const MAX_PICTURE_WIDTH = 1600;
/** A loaded site is faded in over 300ms; before that there is little to see. */
const FADE_IN_MS = 400;
/** Drawings have soft edges; erased this much wider, in CSS pixels. */
const ERASE_MARGIN = 2;
const FILL_BLUR = 24;
const FILL_DISTANCES = [1, 2, 4, 6, 9, 13, 18, 24];
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/** Our own UI that can be over a site. */
const OCCLUDERS = [
  "nav",
  "aside",
  "[role='toolbar']",
  "[data-radix-popper-content-wrapper]",
  "[data-sonner-toast]",
  ".moodmark-canvas .context-menu",
  ".moodmark-canvas .excalidraw-wysiwyg",
  ".moodmark-canvas a[target='_blank']",
  "[data-canvas-exit]",
].join(",");

/** Dialogs dim the whole page, so there is nothing to cut out. */
export const isPageCovered = () =>
  document.querySelector(
    "[data-slot='dialog-overlay'], [data-slot='drawer-overlay'], .excalidraw .Modal",
  ) !== null;

const canCapture = () => !document.hidden && !isPageCovered();

export type CapturableSite = { id: string; data: CanvasSiteData };

let lastCaptureAt = 0;
let queue: Promise<unknown> = Promise.resolve();

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** When the site's live page finished loading, or never. */
const isShowingSite = (root: HTMLElement, id: string) => {
  const frame = root.querySelector<HTMLIFrameElement>(
    `[data-canvas-item="${CSS.escape(id)}"] iframe`,
  );
  const loadedAt = Number(frame?.dataset.loadedAt);
  return loadedAt > 0 && Date.now() - loadedAt > FADE_IN_MS;
};

/** Less of the site than this in view is not worth a picture. */
const MIN_COVERAGE = 0.5;
const SAMPLE_SIZE = 32;

/** How much of a layer holds anything, from a small copy of it. */
const getCoverage = (layer: OffscreenCanvas) => {
  const context = new OffscreenCanvas(SAMPLE_SIZE, SAMPLE_SIZE).getContext(
    "2d",
  );
  if (!context) return 0;
  context.drawImage(layer, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  let filled = 0;
  for (let index = 3; index < data.length; index += 4)
    if ((data[index] ?? 0) > 127) filled += 1;
  return filled / (SAMPLE_SIZE * SAMPLE_SIZE);
};

type Placed = NonNullable<ReturnType<Underlay["getPlacement"]>>;

const draw = async (
  image: ImageBitmap,
  root: HTMLElement,
  underlay: Underlay,
  { id, data }: CapturableSite,
  placed: Placed,
) => {
  const view = underlay.getView();
  const rootRect = root.getBoundingClientRect();
  const ratio = image.width / window.innerWidth;
  const previous = getSitePicture(id, data);
  // Never less sharp than the picture it replaces.
  const width = Math.round(
    Math.min(
      MAX_PICTURE_WIDTH,
      Math.max(placed.width * view.zoom * ratio, previous?.width ?? 0),
    ),
  );
  const height = Math.round((width * placed.height) / placed.width);
  if (width < 1 || height < 1) return undefined;

  // From window coordinates to the picture's, rotation undone.
  const centerX =
    rootRect.left + (placed.x + placed.width / 2 + view.scrollX) * view.zoom;
  const centerY =
    rootRect.top + (placed.y + placed.height / 2 + view.scrollY) * view.zoom;
  const scale = width / (placed.width * view.zoom);
  const newLayer = () => {
    const context = new OffscreenCanvas(width, height).getContext("2d");
    if (!context) throw new Error("No 2D canvas context.");
    return context;
  };
  const toWindow = (context: OffscreenCanvasRenderingContext2D) => {
    context.setTransform(1, 0, 0, 1, width / 2, height / 2);
    context.rotate(-placed.angle);
    context.scale(scale, scale);
    context.translate(-centerX, -centerY);
  };

  const fresh = newLayer();
  fresh.imageSmoothingQuality = "high";
  toWindow(fresh);
  fresh.drawImage(image, 0, 0, window.innerWidth, window.innerHeight);

  fresh.globalCompositeOperation = "destination-out";
  for (const canvas of root.querySelectorAll("canvas")) {
    const rect = canvas.getBoundingClientRect();
    for (const dx of [-ERASE_MARGIN, 0, ERASE_MARGIN])
      for (const dy of [-ERASE_MARGIN, 0, ERASE_MARGIN])
        fresh.drawImage(
          canvas,
          rect.left + dx,
          rect.top + dy,
          rect.width,
          rect.height,
        );
  }
  for (const element of document.querySelectorAll(OCCLUDERS)) {
    const rect = element.getBoundingClientRect();
    fresh.fillRect(rect.left, rect.top, rect.width, rect.height);
  }
  for (const other of underlay.getItemsAbove(id)) {
    fresh.save();
    fresh.translate(
      rootRect.left + (other.x + other.width / 2 + view.scrollX) * view.zoom,
      rootRect.top + (other.y + other.height / 2 + view.scrollY) * view.zoom,
    );
    fresh.rotate(other.angle);
    const otherWidth = other.width * view.zoom;
    const otherHeight = other.height * view.zoom;
    fresh.fillRect(-otherWidth / 2, -otherHeight / 2, otherWidth, otherHeight);
    fresh.restore();
  }

  // Out of view or covered: what there is already says more.
  if (getCoverage(fresh.canvas) < MIN_COVERAGE) return undefined;

  const picture = newLayer();
  picture.drawImage(fresh.canvas, 0, 0);
  picture.globalCompositeOperation = "destination-over";
  // Thin gaps left by drawings: spread what is right beside them inward. Not
  // the previous picture, which may be of another part of the page.
  for (const distance of FILL_DISTANCES)
    for (const [x, y] of DIRECTIONS)
      picture.drawImage(fresh.canvas, x * distance, y * distance);
  // Wide ones, behind the nav or out of view: how it looked before.
  if (previous) {
    const old = await createImageBitmap(previous.blob);
    picture.drawImage(old, 0, 0, width, (old.height / old.width) * width);
    old.close();
  }
  picture.filter = `blur(${FILL_BLUR}px)`;
  picture.drawImage(fresh.canvas, 0, 0);
  return { blob: await encode(picture.canvas), width, height };
};

type CaptureOptions = {
  boardId: string;
  root: HTMLElement;
  underlay: Underlay;
  sites: readonly CapturableSite[];
};

const captureNow = async ({
  boardId,
  root,
  underlay,
  sites,
}: CaptureOptions) => {
  const getShown = () =>
    sites.filter(({ id }) => {
      const placed = underlay.getPlacement(id);
      return (
        placed !== undefined &&
        // A see-through site would be mixed with the board's color.
        placed.opacity === 100 &&
        isShowingSite(root, id)
      );
    });
  if (!canCapture() || getShown().length === 0) return;
  const gap = MIN_CAPTURE_GAP_MS - (Date.now() - lastCaptureAt);
  if (gap > 0) await wait(gap);
  const shown = getShown().flatMap((site) => {
    const placed = underlay.getPlacement(site.id);
    return placed ? [{ site, placed }] : [];
  });
  if (!canCapture() || !root.isConnected || shown.length === 0) return;

  const view = underlay.getView();
  lastCaptureAt = Date.now();
  const image = await captureTab();
  if (!image) return;
  try {
    // A dialog or another page may have opened while the tab was captured.
    if (!canCapture() || !root.isConnected) return;
    for (const { site, placed } of shown) {
      // Moved meanwhile: the cut-out would be of the wrong place.
      if (underlay.getView() !== view) return;
      if (underlay.getPlacement(site.id) !== placed) continue;
      const picture = await draw(image, root, underlay, site, placed);
      if (!picture) continue;
      await saveSitePicture(boardId, site.id, {
        ...picture,
        url: site.data.url,
        siteWidth: site.data.siteWidth,
      });
    }
  } finally {
    image.close();
  }
};

/** One capture at a time. Never rejects: a site unloads without a picture. */
export const captureSites = (options: CaptureOptions): Promise<void> => {
  const capture = queue
    .then(() => captureNow(options))
    .catch((cause: unknown) =>
      console.warn("Could not capture a site on the canvas.", cause),
    );
  queue = capture;
  return capture;
};
