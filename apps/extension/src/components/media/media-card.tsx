import { memo, type KeyboardEvent } from "react";
import { Heart, PencilLine, SquareArrowOutUpRight } from "lucide-react";
import {
  BoardCardTagList,
  favouriteButtonClass,
} from "@/components/moodmarks/card";
import { Checkbox as MoodmarkCheckbox } from "@/components/moodmarks/moodmark-checkbox";
import { Button } from "@/components/ui/button";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { updateMediaItem } from "@/lib/media/storage";
import { cn } from "@/lib/utils";
import { setMediaSelectedId } from "@/stores/media";
import type { MediaDisplay } from "@/stores/media";
import type { MediaItem } from "@/types";
import { hostOf, mediaLabel } from "./filters";
import { MediaPreview } from "./media-preview";

/** The frame the Moodmarks board draws around a site preview. */
export const MEDIA_FRAME_CLASS =
  "overflow-hidden rounded-[6px] border-2 border-[rgb(74_74_74/70%)] bg-muted shadow-[-2px_2px_45px_-8px_rgb(74_74_74/53%)]";

/** Compact action buttons, so the caption stays tight under the media. */
const CARD_BUTTON_CLASS =
  "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5";

/** Saved sizes within 2% of the real shape are left alone. */
const SIZE_TOLERANCE = 0.02;

/** Where "open" goes: the page it was found on, else the file itself. */
export const mediaOpenUrl = (item: MediaItem) => item.pageUrl || item.url;

type MediaCardProps = {
  item: MediaItem;
  /** The bulk select menu is open: cards show checkboxes. */
  selectOpen: boolean;
  selected: boolean;
  onOpen: (id: string) => void;
  onEdit: (item: MediaItem) => void;
  /** Which card parts the eye menu shows. */
  display: MediaDisplay;
};

/** Memoized: a search keystroke re-renders only the grid, not every card. */
export const MediaCard = memo(function MediaCard({
  item,
  selectOpen,
  selected,
  onOpen,
  onEdit,
  display,
}: MediaCardProps) {
  const { ref, near } = useNearViewport<HTMLElement>();
  const label = mediaLabel(item);
  const openUrl = mediaOpenUrl(item);
  const host = hostOf(item.pageUrl) || hostOf(item.url);
  // Untitled items already show their host as the label.
  const source = host === label ? "" : host;
  const showTitle = display.title;
  const showLink = display.link && Boolean(source);
  const showText = showTitle || showLink;
  const showTags = display.tags && item.tags.length > 0;
  const showRow = showText || display.buttons;

  // While selecting, a click selects instead of opening the lightbox.
  const handleOpen = () => {
    if (selectOpen) setMediaSelectedId(item.id, !selected);
    else onOpen(item.id);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    handleOpen();
  };
  const handleFavourite = () =>
    void updateMediaItem(item.id, { favourite: !item.favourite });
  // The board places cards by their saved size; keep it true to the media.
  const handleNaturalSize = (width: number, height: number) => {
    if (!item.width || !item.height) {
      void updateMediaItem(item.id, { width, height });
      return;
    }
    const saved = item.width / item.height;
    if (Math.abs(saved - width / height) / saved > SIZE_TOLERANCE)
      void updateMediaItem(item.id, { width, height });
  };

  return (
    <article ref={ref} className="relative">
      {selectOpen && (
        <MoodmarkCheckbox
          checked={selected}
          onCheckedChange={(checked) => setMediaSelectedId(item.id, checked)}
          wrapperClassName="absolute top-0 -left-2 z-40"
          aria-label={`Select ${label}`}
        />
      )}
      <div
        role="button"
        tabIndex={0}
        aria-label={`View ${label}`}
        onClick={handleOpen}
        onKeyDown={handleKeyDown}
        className={cn(
          MEDIA_FRAME_CLASS,
          "cursor-zoom-in outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          selectOpen && "cursor-pointer",
          selected && "ring-3 ring-primary",
        )}
      >
        <MediaPreview
          item={item}
          variant="card"
          active={near}
          onNaturalSize={handleNaturalSize}
        />
      </div>

      {(showRow || showTags) && (
        <div className="mt-1.5 flex flex-col gap-2 px-0.5">
          {showRow && (
            <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <div className="flex min-w-0 flex-col">
                {showTitle && (
                  <p className="truncate text-sm leading-tight font-semibold text-foreground">
                    {label}
                  </p>
                )}
                {showLink && (
                  <p className="truncate text-xs leading-tight text-foreground/65">
                    {source}
                  </p>
                )}
              </div>
              {display.buttons && (
                <div className="flex shrink-0 gap-0.5">
                  {openUrl && (
                    <Button
                      asChild
                      variant="secondary"
                      className={CARD_BUTTON_CLASS}
                    >
                      <a
                        href={openUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={item.pageUrl ? "Go to page" : "Open file"}
                      >
                        <SquareArrowOutUpRight />
                      </a>
                    </Button>
                  )}
                  <Button
                    title={
                      item.favourite
                        ? "Remove from favourites"
                        : "Add to favourites"
                    }
                    aria-pressed={item.favourite}
                    variant="secondary"
                    className={cn(
                      favouriteButtonClass(item.favourite),
                      CARD_BUTTON_CLASS,
                    )}
                    onClick={handleFavourite}
                  >
                    <Heart
                      className={cn(item.favourite && "fill-current")}
                      strokeWidth={2}
                    />
                  </Button>
                  <Button
                    title="Edit"
                    variant="secondary"
                    className={CARD_BUTTON_CLASS}
                    onClick={() => onEdit(item)}
                  >
                    <PencilLine />
                  </Button>
                </div>
              )}
            </div>
          )}

          {showTags && (
            <>
              {showRow && (
                <div className="h-px w-full bg-primary dark:bg-primary/25" />
              )}
              <BoardCardTagList tags={item.tags} />
            </>
          )}
        </div>
      )}
    </article>
  );
});
