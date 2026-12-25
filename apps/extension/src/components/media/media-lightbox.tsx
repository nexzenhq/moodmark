import {
  useCallback,
  useEffect,
  useRef,
  type Ref,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  ImageOff,
  SquareArrowOutUpRight,
  Trash2,
  X,
} from "lucide-react";
import {
  BoardCardTagList,
  favouriteButtonClass,
} from "@/components/moodmarks/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useMediaSrc } from "@/hooks/use-media-src";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { deleteMediaWithUndo } from "@/lib/media/delete-undo";
import { updateMediaItem } from "@/lib/media/storage";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types";
import { mediaLabel } from "./filters";
import { CopyButton } from "./media-details";
import { mediaOpenUrl } from "./media-card";
import { MediaPreview } from "./media-preview";
import { Zoomable } from "./zoomable";

/** How close to a side, as a share of the stage's width, shows its arrow. */
const SIDE_ZONE = 0.22;

type Side = "previous" | "next";

const BAR_BUTTON_CLASS = "size-9 bg-white/10 text-white hover:bg-white/20";

type MediaLightboxProps = {
  /** The items the board is showing, in order; arrows move through them. */
  items: MediaItem[];
  openId: string | null;
  onOpenChange: (id: string | null) => void;
};

export const MediaLightbox = ({
  items,
  openId,
  onOpenChange,
}: MediaLightboxProps) => {
  const index = items.findIndex((item) => item.id === openId);
  const item = items[index];
  const previous = items[index - 1];
  const next = items[index + 1];
  const open = Boolean(item);
  const stageRef = useRef<HTMLDivElement>(null);
  const [nearSide, setNearSide] = useState<Side | null>(null);

  // Like a photo viewer: an arrow shows only while the pointer is near its
  // side. The pointer moves over the page, not one element, so it's followed
  // on the window while the viewer is open.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- tracks the pointer on the window while the lightbox is open
  useEffect(() => {
    if (!open) return;
    const handlePointerMove = (event: PointerEvent) => {
      const stage = stageRef.current?.getBoundingClientRect();
      if (!stage) return;
      const inside =
        event.clientY >= stage.top && event.clientY <= stage.bottom;
      const x = (event.clientX - stage.left) / stage.width;
      setNearSide(
        !inside
          ? null
          : x <= SIDE_ZONE
            ? "previous"
            : x >= 1 - SIDE_ZONE
              ? "next"
              : null,
      );
    };
    window.addEventListener("pointermove", handlePointerMove);
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [open]);

  const handleKeyDown = (event: KeyboardEvent) => {
    // Already handled inside, e.g. the zoom slider's own arrow keys.
    if (event.defaultPrevented) return;
    if (event.key === "ArrowLeft" && previous) onOpenChange(previous.id);
    if (event.key === "ArrowRight" && next) onOpenChange(next.id);
  };

  const handleDelete = () => {
    if (!item) return;
    // Stay in the viewer on the next item, if there is one.
    onOpenChange(next?.id ?? previous?.id ?? null);
    void deleteMediaWithUndo([item.id]);
  };

  // The page it came from, else the file itself.
  const link = item ? item.pageUrl || item.url : "";
  const size =
    item?.width && item.height ? `${item.width} × ${item.height}` : "";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onOpenChange(null);
      }}
    >
      <DialogContent
        showCloseButton={false}
        onKeyDown={handleKeyDown}
        // Full screen, letting clicks through to the overlay (which closes
        // the viewer) everywhere but the bars, arrows and media.
        className="pointer-events-none! top-0 left-0 flex h-svh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-black/60 p-0 text-white ring-0 sm:max-w-none"
      >
        {item && (
          <>
            {/* One row: everything below it goes to the media. */}
            <header className="pointer-events-auto flex items-center justify-between gap-4 px-6 pt-4 pb-2">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <DialogTitle className="max-w-[40%] shrink-0 truncate text-base font-semibold text-white">
                  {mediaLabel(item)}
                </DialogTitle>
                <DialogDescription asChild>
                  <div className="flex min-w-0 items-center gap-3 text-sm text-white/60">
                    {link && (
                      <span className="flex min-w-0 items-center gap-1">
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={link}
                          className="truncate hover:text-white hover:underline"
                        >
                          {link}
                        </a>
                        <CopyButton
                          text={link}
                          label="Copy link"
                          className="-mr-1.5 shrink-0 text-white/60 hover:bg-white/10 hover:text-white"
                        />
                      </span>
                    )}
                    {size && (
                      <span className="shrink-0 tabular-nums">{size}</span>
                    )}
                    {!link && !size && <span>Saved locally</span>}
                  </div>
                </DialogDescription>
                {item.tags.length > 0 && (
                  <BoardCardTagList
                    tags={item.tags}
                    className="shrink-0 flex-nowrap"
                  />
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                {mediaOpenUrl(item) && (
                  <Button asChild variant="ghost" className={BAR_BUTTON_CLASS}>
                    <a
                      href={mediaOpenUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={item.pageUrl ? "Go to page" : "Open file"}
                    >
                      <SquareArrowOutUpRight />
                    </a>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  aria-pressed={item.favourite}
                  title={
                    item.favourite
                      ? "Remove from favourites"
                      : "Add to favourites"
                  }
                  className={cn(
                    BAR_BUTTON_CLASS,
                    item.favourite && favouriteButtonClass(true),
                    // The shared favourite style sets its own, smaller size.
                    "size-9",
                  )}
                  onClick={() =>
                    void updateMediaItem(item.id, {
                      favourite: !item.favourite,
                    })
                  }
                >
                  <Heart className={cn(item.favourite && "fill-current")} />
                </Button>
                <Button
                  variant="ghost"
                  className={BAR_BUTTON_CLASS}
                  title="Delete"
                  onClick={handleDelete}
                >
                  <Trash2 />
                </Button>
                <DialogClose asChild>
                  <Button
                    variant="ghost"
                    className={BAR_BUTTON_CLASS}
                    title="Close"
                  >
                    <X />
                  </Button>
                </DialogClose>
              </div>
            </header>

            <div
              ref={stageRef}
              className="relative flex min-h-0 flex-1 px-20 py-2"
            >
              <Zoomable key={item.id}>
                <MediaPreview
                  key={item.id}
                  item={item}
                  variant="lightbox"
                  className="h-[calc(100svh-12.5rem)] w-auto max-w-full object-contain"
                />
              </Zoomable>
              <SideArrow
                side="previous"
                target={previous}
                visible={nearSide === "previous"}
                onGo={onOpenChange}
              >
                <ChevronLeft />
              </SideArrow>
              <SideArrow
                side="next"
                target={next}
                visible={nearSide === "next"}
                onGo={onOpenChange}
              >
                <ChevronRight />
              </SideArrow>
            </div>

            <ThumbnailStrip
              items={items}
              currentId={item.id}
              onSelect={onOpenChange}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

type SideArrowProps = {
  side: Side;
  /** The item it goes to; none at either end. */
  target: MediaItem | undefined;
  visible: boolean;
  onGo: (id: string) => void;
  children: ReactNode;
};

/**
 * At an end the arrow is unavailable but stays focusable: a disabled button
 * would drop focus out of the viewer, and the arrow keys with it.
 */
const SideArrow = ({
  side,
  target,
  visible,
  onGo,
  children,
}: SideArrowProps) => {
  const shown = visible && Boolean(target);
  return (
    <Button
      variant="ghost"
      aria-label={side === "previous" ? "Previous" : "Next"}
      aria-disabled={!target}
      onClick={() => target && onGo(target.id)}
      className={cn(
        "absolute top-1/2 -mt-6 size-12 rounded-full bg-black/55 text-white backdrop-blur-sm transition-opacity duration-150 hover:bg-black/75 [&_svg:not([class*='size-'])]:size-6",
        side === "previous" ? "left-4" : "right-4",
        shown
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0",
        target && "focus-visible:pointer-events-auto focus-visible:opacity-100",
      )}
    >
      {children}
    </Button>
  );
};

type ThumbnailStripProps = {
  items: MediaItem[];
  currentId: string;
  onSelect: (id: string) => void;
};

/**
 * Every item the board shows, so the neighbours are visible at a glance. The
 * current one stays in the middle and the strip slides under it, even at
 * either end (the padding lets the first and last reach the middle).
 */
const ThumbnailStrip = ({
  items,
  currentId,
  onSelect,
}: ThumbnailStripProps) => {
  const settledRef = useRef(false);

  // Runs when the current thumbnail changes: centred at once on opening,
  // then gliding as the viewer moves.
  const centreCurrent = useCallback(
    (element: HTMLButtonElement | null) => {
      if (!element || !currentId) return;
      element.scrollIntoView({
        behavior: settledRef.current ? "smooth" : "instant",
        block: "nearest",
        inline: "center",
      });
      settledRef.current = true;
    },
    [currentId],
  );

  return (
    <nav
      aria-label="All images & videos"
      className="pointer-events-auto flex shrink-0 [scrollbar-width:none] gap-1.5 overflow-x-auto px-[calc(50%-1.75rem)] pt-2 pb-4"
    >
      {items.map((item) => (
        <Thumbnail
          key={item.id}
          ref={item.id === currentId ? centreCurrent : undefined}
          item={item}
          current={item.id === currentId}
          onSelect={onSelect}
        />
      ))}
    </nav>
  );
};

const Thumbnail = ({
  ref,
  item,
  current,
  onSelect,
}: {
  ref?: Ref<HTMLButtonElement>;
  item: MediaItem;
  current: boolean;
  onSelect: (id: string) => void;
}) => {
  const { ref: nearRef, near } = useNearViewport<HTMLSpanElement>("200px");
  const src = useMediaSrc(item, near);
  const [failed, setFailed] = useState(false);
  const imageSrc = item.kind === "video" ? item.posterUrl : src;
  const label = mediaLabel(item);

  return (
    <button
      type="button"
      ref={ref}
      title={label}
      aria-label={`View ${label}`}
      aria-current={current || undefined}
      onClick={() => onSelect(item.id)}
      className={cn(
        "relative size-14 shrink-0 overflow-hidden rounded-md bg-white/10 transition-[opacity,box-shadow] outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        current
          ? "opacity-100 ring-2 ring-primary"
          : "opacity-55 hover:opacity-100",
      )}
    >
      <span ref={nearRef} className="absolute inset-0 grid place-items-center">
        {near && imageSrc && !failed ? (
          <img
            src={imageSrc}
            alt=""
            draggable={false}
            onError={() => setFailed(true)}
            className="size-full object-cover"
          />
        ) : near && item.kind === "video" && item.url && !failed ? (
          <video
            src={item.url}
            muted
            preload="metadata"
            onError={() => setFailed(true)}
            className="size-full object-cover"
          />
        ) : item.kind === "video" ? (
          <Film className="size-4 text-white/50" />
        ) : (
          <ImageOff className="size-4 text-white/50" />
        )}
      </span>
    </button>
  );
};
