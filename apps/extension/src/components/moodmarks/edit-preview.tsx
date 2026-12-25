import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useStore } from "@nanostores/react";
import { motion } from "motion/react";
import { PREVIEW_FRAME_NAME } from "@/lib/bookmarks/preview-frame";
import { cn } from "@/lib/utils";
import { $editPreviewFrame } from "@/stores/analysis";
import {
  $editPreviewViewport,
  $previewDesktopSize,
  $previewResizeDevice,
  CUSTOM_DIMENSION_LIMITS,
  formatPixelSize,
  getPreviewDimensions,
  PREVIEW_DEVICE_SIZES,
  setCustomPreviewSize,
  setPreviewDevice,
  type PreviewDevice,
  type PreviewDimensions,
} from "@/stores/edit-preview";
import { BoardCardSummary, BoardCardTagList } from "./card";
import { PreviewSizeControls } from "./preview-size-controls";
import { SiteLoading } from "./site-loading";

/** Sites render at least this wide, then shrink to fit, so narrow windows still show the desktop layout. */
const MIN_SITE_WIDTH = 1280;
/** The frame's border width, in px. */
const FRAME_BORDER = 2;

type FrameSize = PreviewDimensions;

type FrameLayout = {
  /** The frame's inner size on screen. */
  box: FrameSize;
  /** The size the site is laid out at, before scaling. */
  site: FrameSize;
  scale: number;
};

const getAvailableSize = (space: FrameSize): FrameSize => ({
  width: Math.max(0, space.width - FRAME_BORDER * 2),
  height: Math.max(0, space.height - FRAME_BORDER * 2),
});

/**
 * The scale desktop is shown at. Every size uses it, so text reads the same
 * size whichever is picked, unless the size must shrink further to fit.
 */
const getBaseScale = (available: FrameSize) =>
  Math.min(1, available.width / MIN_SITE_WIDTH);

/**
 * Desktop fills the space, laid out at MIN_SITE_WIDTH or wider. A device
 * size keeps its own dimensions at the base scale, shrinking to fit.
 */
const getFrameLayout = (
  space: FrameSize,
  dimensions: PreviewDimensions | null,
): FrameLayout => {
  const available = getAvailableSize(space);
  const baseScale = getBaseScale(available);

  if (!dimensions) {
    return {
      box: available,
      site: {
        width: available.width / baseScale,
        height: available.height / baseScale,
      },
      scale: baseScale,
    };
  }

  const scale = Math.min(
    baseScale,
    available.width / dimensions.width,
    available.height / dimensions.height,
  );
  return {
    box: {
      width: dimensions.width * scale,
      height: dimensions.height * scale,
    },
    site: dimensions,
    scale,
  };
};

/** How close, in screen px, a dragged size must come to a preset to snap to it. */
const SNAP_DISTANCE = 12;

type ResizeTarget = {
  device: PreviewDevice;
  /** The site's size, or null when it fills the preview (desktop). */
  dimensions: PreviewDimensions | null;
};

/**
 * The size a resized frame stands for: a preset it is within `snapDistance`
 * of (desktop when it fills the space), otherwise a Custom size.
 */
const resolveResize = (
  box: FrameSize,
  space: FrameSize,
  snapDistance: number,
): ResizeTarget => {
  const available = getAvailableSize(space);
  const baseScale = getBaseScale(available);
  if (
    available.width - box.width <= snapDistance &&
    available.height - box.height <= snapDistance
  ) {
    return { device: "desktop", dimensions: null };
  }

  const site = {
    width: Math.round(box.width / baseScale),
    height: Math.round(box.height / baseScale),
  };
  // Compared on screen: a preset that must shrink to fit is drawn smaller
  // than its base-scale size.
  const isNear = (preset: PreviewDimensions) => {
    const shown = getFrameLayout(space, preset).box;
    return (
      Math.abs(shown.width - box.width) <= snapDistance &&
      Math.abs(shown.height - box.height) <= snapDistance
    );
  };
  for (const device of ["tablet", "mobile"] as const) {
    const preset = PREVIEW_DEVICE_SIZES[device];
    if (isNear(preset)) return { device, dimensions: preset };
  }
  return { device: "custom", dimensions: site };
};

type EditPreviewProps = {
  title: string;
  /** The URL as typed, for the link. */
  url: string;
  /** The last settled, valid URL: the site shown in the frame. */
  siteUrl: string;
  favicon?: string;
  tags: string[];
};

/**
 * Only its visible parts take clicks: empty space passes through to the
 * overlay, so clicking it closes the drawer.
 *
 * Live preview of the moodmark being edited, shown left of the edit form.
 * It renders inside the drawer content, so it slides up with the form and
 * using it never counts as a click outside.
 *
 * It has no panel of its own and sits straight on the near-black overlay, so
 * it always uses the dark theme.
 *
 * Shown only when it gets at least 400px: the sheet must fit the 28rem form,
 * the 1rem gap and the preview (448px + 16px + 400px = 864px).
 */
export const EditPreview = ({
  title,
  url,
  siteUrl,
  favicon,
  tags,
}: EditPreviewProps) => (
  <section
    aria-label="Moodmark preview"
    className="dark pointer-events-none hidden min-w-0 flex-1 flex-col gap-3 overflow-hidden text-foreground @min-[864px]:flex"
  >
    <PreviewFrame title={title} url={siteUrl} />
    <div className="flex shrink-0 items-center gap-4 px-1">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex min-w-0 items-center gap-2 *:pointer-events-auto">
          <BoardCardSummary title={title} url={url} favicon={favicon} />
        </div>
        {tags.length > 0 && (
          <BoardCardTagList tags={tags} className="*:pointer-events-auto" />
        )}
      </div>
      <div className="pointer-events-auto">
        <PreviewSizeControls />
      </div>
    </div>
  </section>
);

/**
 * Fills the space it is given. Desktop lays the site out at the frame's
 * width, or at MIN_SITE_WIDTH scaled down when the frame is narrower. Other
 * sizes lay it out at their own dimensions at the same scale, shrinking
 * further only to fit, centered.
 *
 * The grip on its bottom-right corner resizes it; near a preset it snaps to
 * that preset, elsewhere it sets a Custom size.
 */
const PreviewFrame = ({ title, url }: { title: string; url: string }) => {
  const viewport = useStore($editPreviewViewport);
  const [space, setSpace] = useState<FrameSize | null>(null);
  // The size being dragged to, until the drag ends.
  const [drag, setDrag] = useState<ResizeTarget | null>(null);
  // Each URL gets a new iframe, so a stale value means the current one is
  // loading. Hiding the preview removes the iframe, so it resets this too.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const isLoaded = loadedUrl === url;
  const isDragging = drag !== null;

  // A new size (a preset, Custom, or a drag released) briefly shows its
  // label, like a drag does. Opening the preview doesn't.
  const targetDimensions = getPreviewDimensions(viewport);
  const sizeKey = targetDimensions
    ? formatPixelSize(targetDimensions)
    : "desktop";
  const [lastSizeKey, setLastSizeKey] = useState(sizeKey);
  const [sizeChanged, setSizeChanged] = useState(false);
  if (sizeKey !== lastSizeKey) {
    setLastSizeKey(sizeKey);
    setSizeChanged(true);
  }

  // Shares the frame with the analysis panel (see `$editPreviewFrame`).
  // Stable per URL, so a re-render doesn't reset its loaded state.
  const setFrameRef = useCallback(
    (frame: HTMLIFrameElement | null) => {
      if (!frame) return;
      $editPreviewFrame.set({ frame, url, loaded: false });
      return () => {
        if ($editPreviewFrame.get()?.frame === frame)
          $editPreviewFrame.set(null);
      };
    },
    [url],
  );

  const setStageRef = useCallback((stage: HTMLDivElement | null) => {
    if (!stage) return;
    const observer = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = stage;
      setSpace({ width, height });
      if (width === 0) setLoadedUrl(null);
      // The Desktop button's tooltip shows the size it would fill.
      else
        $previewDesktopSize.set(getFrameLayout({ width, height }, null).site);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // A hidden preview measures 0 wide: load nothing until it is shown.
  const isShown = space !== null && space.width > 0;
  const layout = isShown
    ? getFrameLayout(space, drag ? drag.dimensions : targetDimensions)
    : null;

  const handleResize = (box: FrameSize) => {
    if (!space) return;
    const target = resolveResize(box, space, SNAP_DISTANCE);
    setDrag(target);
    $previewResizeDevice.set(target.device);
  };

  /** `snap` is off for arrow keys, so their small steps can leave a preset. */
  const handleResizeEnd = (box: FrameSize, snap: boolean) => {
    setDrag(null);
    $previewResizeDevice.set(null);
    if (!space) return;
    const { device, dimensions } = resolveResize(
      box,
      space,
      snap ? SNAP_DISTANCE : 0.5,
    );
    if (device === "custom" && dimensions) setCustomPreviewSize(dimensions);
    else if (device !== "custom") setPreviewDevice(device);
  };

  return (
    <div
      ref={setStageRef}
      className="relative flex min-h-0 flex-1 items-center justify-center"
    >
      <div
        className={cn(
          "relative size-full transition-[width,height] duration-300 ease-out",
          // The frame follows the pointer without lag.
          isDragging && "transition-none",
        )}
        style={
          layout
            ? {
                width: layout.box.width + FRAME_BORDER * 2,
                height: layout.box.height + FRAME_BORDER * 2,
              }
            : undefined
        }
      >
        <div
          aria-busy={!isLoaded}
          className={cn(
            "pointer-events-auto relative size-full overflow-hidden rounded-md border-2 transition-[border-color,background-color] duration-300 ease-out",
            // While loading, the whole frame is the plain loading card.
            isLoaded
              ? "border-[rgba(74,74,74,0.7)]"
              : "border-transparent bg-muted",
          )}
        >
          {!isLoaded && <SiteLoading className="absolute inset-0" />}
          {layout && (
            // Keyed by URL: a new iframe per site keeps edits out of the
            // tab's history, and a size change never reloads it.
            <iframe
              key={url}
              src={url}
              // Lets the preview's content script find this frame.
              name={PREVIEW_FRAME_NAME}
              title={`Preview of ${title || url}`}
              ref={setFrameRef}
              onLoad={(event) => {
                setLoadedUrl(url);
                $editPreviewFrame.set({
                  frame: event.currentTarget,
                  url,
                  loaded: true,
                });
              }}
              className={cn(
                "absolute top-0 left-0 origin-top-left border-none transition-[opacity,transform] duration-300 ease-out",
                !isLoaded && "opacity-0",
                // The drag must not lose the pointer to the site.
                isDragging && "pointer-events-none transition-none",
                // Nor to the side panel's resize drag.
                "in-data-resizing:pointer-events-none",
              )}
              style={{
                width: layout.site.width,
                height: layout.site.height,
                transform: `scale(${layout.scale})`,
              }}
            />
          )}
        </div>
        {layout && isDragging && (
          <ResizeSizeLabel size={drag.dimensions ?? layout.site} />
        )}
        {layout && !isDragging && sizeChanged && (
          // Keyed by size, so each change shows it again.
          <ResizeSizeLabel key={sizeKey} size={layout.site} fadeOut />
        )}
        {layout && space && (
          <FrameResizeGrip
            size={layout.box}
            minSize={
              CUSTOM_DIMENSION_LIMITS.min *
              getBaseScale(getAvailableSize(space))
            }
            maxSize={getAvailableSize(space)}
            onResize={handleResize}
            onResizeEnd={handleResizeEnd}
          />
        )}
      </div>
    </div>
  );
};

/** How much of the label's bottom-right corner is cut away for the grip. */
const LABEL_NOTCH = "0.5rem";
/** After a preset change: held while the frame animates, then faded. */
const LABEL_FADE = { delay: 0.7, duration: 0.3 } as const;

/**
 * The site's size while the frame is dragged, floating in its bottom-right
 * corner. The corner nearest the grip is cut at an angle to clear it.
 */
const ResizeSizeLabel = ({
  size,
  fadeOut = false,
}: {
  size: FrameSize;
  /** Shown for a moment after a size change, then faded out. */
  fadeOut?: boolean;
}) => (
  <motion.span
    aria-live="polite"
    initial={{ opacity: 1 }}
    animate={{ opacity: fadeOut ? 0 : 1 }}
    transition={LABEL_FADE}
    className="pointer-events-none absolute right-2 bottom-2 z-10 flex h-6 items-center rounded-sm bg-secondary/75 px-2 text-sm leading-none font-medium text-foreground tabular-nums backdrop-blur-[25px]"
    style={{
      clipPath: `polygon(0 0, 100% 0, 100% calc(100% - ${LABEL_NOTCH}), calc(100% - ${LABEL_NOTCH}) 100%, 0 100%)`,
    }}
  >
    {formatPixelSize(size)}
  </motion.span>
);

/** Pointer travel to frame growth: the frame stays centered, so it grows on both sides. */
const DRAG_GROWTH = 2;
const KEY_STEP = 10;
const KEY_STEP_LARGE = 50;

type FrameResizeGripProps = {
  /** The frame's inner size on screen. */
  size: FrameSize;
  /** The smallest width and height on screen. */
  minSize: number;
  maxSize: FrameSize;
  onResize: (size: FrameSize) => void;
  /** `snap` is true for drags, false for arrow keys. */
  onResizeEnd: (size: FrameSize, snap: boolean) => void;
};

/**
 * Drags the frame's bottom-right corner; the corner follows the pointer.
 * Arrow keys resize it in steps (Shift for larger ones).
 */
const FrameResizeGrip = ({
  size,
  minSize,
  maxSize,
  onResize,
  onResizeEnd,
}: FrameResizeGripProps) => {
  const dragRef = useRef<{
    x: number;
    y: number;
    start: FrameSize;
    moved: boolean;
  } | null>(null);
  const lastSizeRef = useRef(size);

  const clampSize = ({ width, height }: FrameSize): FrameSize => ({
    width: Math.min(maxSize.width, Math.max(minSize, width)),
    height: Math.min(maxSize.height, Math.max(minSize, height)),
  });

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      start: size,
      moved: false,
    };
    lastSizeRef.current = size;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const next = clampSize({
      width: drag.start.width + (event.clientX - drag.x) * DRAG_GROWTH,
      height: drag.start.height + (event.clientY - drag.y) * DRAG_GROWTH,
    });
    drag.moved = true;
    lastSizeRef.current = next;
    onResize(next);
  };

  const handleDragEnd = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    // A click that never moved keeps the current size as it is.
    if (!drag.moved) return;
    onResizeEnd(lastSizeRef.current, true);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    const deltas: Record<string, [number, number]> = {
      ArrowRight: [step, 0],
      ArrowLeft: [-step, 0],
      ArrowDown: [0, step],
      ArrowUp: [0, -step],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    onResizeEnd(
      clampSize({
        width: size.width + delta[0],
        height: size.height + delta[1],
      }),
      false,
    );
  };

  return (
    <button
      type="button"
      aria-label="Resize preview. Use arrow keys to resize."
      title="Drag to resize"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleDragEnd}
      onLostPointerCapture={handleDragEnd}
      onKeyDown={handleKeyDown}
      className="pointer-events-auto absolute -right-2 -bottom-2 z-10 flex size-6 cursor-nwse-resize touch-none items-center justify-center rounded-full text-[#D1CFC0]/60 transition-colors outline-none hover:text-[#D1CFC0] focus-visible:text-[#D1CFC0] focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <svg viewBox="0 0 10 10" aria-hidden className="size-3">
        <path
          d="M9 1 L1 9 M9 5 L5 9"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
};
