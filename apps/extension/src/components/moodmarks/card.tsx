import { memo, useCallback, useRef, useState } from "react";
import {
  Heart,
  Palette,
  PencilLine,
  SquareArrowOutUpRight,
} from "lucide-react";
import { CopyButton } from "@/components/media/media-details";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useOnDemandSite } from "@/hooks/use-on-demand-site";
import { useSiteShot } from "@/hooks/use-site-shot";
import {
  observePreview,
  retryPreview,
  type PreviewStatus,
} from "@/lib/bookmarks/preview-loader";
import { trackLiveSite } from "@/lib/bookmarks/site-shot-capture";
import { getSiteShotSrc } from "@/lib/bookmarks/site-shots";
import { updateBookmark } from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import {
  setBoardSelectedId,
  type BoardDisplay,
  type BoardLayout,
} from "@/stores/board";
import type { Bookmark } from "@/types";
import type { PanelTab } from "./edit-bookmark";
import { Checkbox as MoodmarkCheckbox } from "./moodmark-checkbox";
import { SiteFavicon } from "./site-favicon";
import { SiteHoverHint, SiteLoading } from "./site-loading";

type BoardCardProps = {
  bookmark: Bookmark;
  visible: boolean;
  selected: boolean;
  selectOpen: boolean;
  layout: BoardLayout;
  /** Live sites in every card, or screenshots that load the site on hover. */
  live: boolean;
  /** Which card parts show under the site. */
  display: BoardDisplay;
  /** Opens the edit view, on the given side panel tab. */
  onEdit: (bookmark: Bookmark, tab?: PanelTab) => void;
};

/**
 * Memoized and store-free: the grid passes each card only its own state, so
 * typing in search or ticking one checkbox re-renders just the cards whose
 * props changed.
 */
export const BoardCard = memo(function BoardCard({
  bookmark,
  visible,
  selected,
  selectOpen,
  layout,
  live,
  display,
  onEdit,
}: BoardCardProps) {
  const onDemand = useOnDemandSite(!live);
  const showSummary = display.title || display.link;
  const showRow = showSummary || display.buttons;
  const showTags = display.tags && bookmark.tags.length > 0;

  return (
    <div
      ref={onDemand.ref}
      className={cn("bookmark h-fit", !visible && "hidden")}
      hidden={!visible}
      {...onDemand.handlers}
    >
      {selectOpen && (
        <MoodmarkCheckbox
          checked={selected}
          onCheckedChange={(checked) =>
            setBoardSelectedId(bookmark.id, checked)
          }
          wrapperClassName="absolute top-0 -left-2 z-40"
          aria-label={`Select ${bookmark.title || bookmark.url}`}
        />
      )}
      <BoardCardSite
        url={bookmark.url}
        title={bookmark.title}
        layout={layout}
        live={live}
        siteLive={onDemand.live}
      />

      {(showRow || showTags) && (
        <div
          className={cn(
            "moodmark-bookmark-content mt-1 flex flex-col gap-2 px-3",
            layout === "moodmark-cs-fullscreen" && "mt-3",
          )}
        >
          {showRow && (
            <div className="flex w-full flex-wrap items-center justify-between gap-4">
              {showSummary && (
                <div
                  className={cn(
                    "flex min-w-0 flex-col",
                    layout === "moodmark-cs-mobile"
                      ? "max-w-81.25"
                      : "max-w-100",
                  )}
                >
                  <BoardCardSummary
                    title={bookmark.title}
                    url={bookmark.url}
                    favicon={bookmark.favicon}
                    showTitle={display.title}
                    showLink={display.link}
                  />
                </div>
              )}
              {display.buttons && (
                <div
                  className={cn(
                    "flex flex-wrap gap-0.5",
                    !showSummary && "ml-auto",
                  )}
                >
                  <Button asChild variant="secondary" className="size-8">
                    <a
                      href={bookmark.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Go to website"
                    >
                      <SquareArrowOutUpRight />
                    </a>
                  </Button>
                  <Button
                    title="Edit bookmark"
                    variant="secondary"
                    className="size-8"
                    onClick={() => onEdit(bookmark)}
                  >
                    <PencilLine />
                  </Button>
                  <Button
                    title="Design analysis"
                    variant="secondary"
                    className="size-8"
                    onClick={() => onEdit(bookmark, "design-analysis")}
                  >
                    <Palette />
                  </Button>
                  <Button
                    title="Add to favourites"
                    variant="secondary"
                    className={favouriteButtonClass(bookmark.favourite)}
                    onClick={() =>
                      void updateBookmark(bookmark.id, {
                        favourite: !bookmark.favourite,
                      })
                    }
                  >
                    <Heart
                      className={cn(bookmark.favourite && "fill-current")}
                      strokeWidth={2}
                    />
                  </Button>
                </div>
              )}
            </div>
          )}

          {showRow && showTags && (
            <div className="h-px w-full bg-primary dark:bg-primary/25" />
          )}
          {showTags && (
            <BoardCardTagList tags={bookmark.tags} className="mb-2" />
          )}
        </div>
      )}
    </div>
  );
});

/** The card's favourite toggle; filled while it is a favourite. */
export const favouriteButtonClass = (favourite: boolean) =>
  cn(
    "size-8",
    favourite &&
      "bg-primary text-primary-foreground hover:bg-primary/85 dark:bg-primary/25 dark:text-primary dark:hover:bg-primary/35",
  );

type BoardCardSummaryProps = {
  title: string;
  url: string;
  favicon?: string;
  showTitle?: boolean;
  showLink?: boolean;
};

/** Favicon, title and link. Shared with the edit drawer's live preview. */
export const BoardCardSummary = ({
  title,
  url,
  favicon,
  showTitle = true,
  showLink = true,
}: BoardCardSummaryProps) => (
  <>
    {showTitle && (
      <p className="flex min-w-0 items-center gap-1.5 text-base font-semibold text-foreground">
        <SiteFavicon url={url} favicon={favicon} />
        <span className="truncate">{title || url}</span>
      </p>
    )}
    {showLink && (
      <div className="flex min-w-0 items-center gap-1">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate text-sm text-foreground/65 hover:underline"
        >
          {url}
        </a>
        <CopyButton text={url} label="Copy link" size="icon-xs" />
      </div>
    )}
  </>
);

type BoardCardTagListProps = {
  tags: string[];
  className?: string;
};

/** Tag badges. Shared with the edit drawer's live preview. */
export const BoardCardTagList = ({
  tags,
  className,
}: BoardCardTagListProps) => (
  <div className={cn("flex flex-wrap gap-1", className)}>
    {tags.map((tag) => (
      <Badge key={tag} className="text-[11px]">
        {tag}
      </Badge>
    ))}
  </div>
);

type BoardCardSiteProps = {
  url: string;
  title: string;
  layout: BoardLayout;
  /** Live mode: every card shows its site. */
  live: boolean;
  /** Preview mode: this card asked for its site (hovered or focused). */
  siteLive: boolean;
};

/**
 * The site preview, in either mode.
 *
 * Live mode: the iframe, loaded by the preview loader once the card is near
 * the viewport, under a loading card until it loads.
 *
 * Preview mode: the site's board screenshot for this layout, else a hint to
 * hover (the loading card once it is loading). The site loads over it on
 * demand and fades in once loaded; unloading removes it, uncovering the shot.
 *
 * The iframe keeps the same slot in both modes, so turning Live on keeps a
 * site that is already loaded, with its state, instead of reloading it.
 * `src` is set here, never by React, so re-renders never reload the page.
 */
const BoardCardSite = memo(function BoardCardSite({
  url,
  title,
  layout,
  live,
  siteLive,
}: BoardCardSiteProps) {
  const shot = useSiteShot(url, layout);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  /** The iframe and URL that last finished loading. */
  const loadedRef = useRef<{ iframe: HTMLIFrameElement; url: string }>(null);
  const [status, setStatus] = useState<PreviewStatus>("loading");
  const isLoaded = status === "loaded";
  const showSite = live || siteLive;

  const setIframeRef = useCallback(
    (iframe: HTMLIFrameElement | null) => {
      iframeRef.current = iframe;
      if (!iframe) return;
      // Switching modes keeps the element; a new element or URL starts over.
      const loaded = loadedRef.current;
      const alreadyLoaded = loaded?.iframe === iframe && loaded.url === url;
      if (!alreadyLoaded) {
        loadedRef.current = null;
        setStatus("loading");
      }

      let untrack: (() => void) | undefined;
      const handleStatus = (next: PreviewStatus) => {
        setStatus(next);
        untrack?.();
        untrack = undefined;
        if (next !== "loaded") return;
        loadedRef.current = { iframe, url };
        untrack = trackLiveSite(iframe, url);
      };

      if (live) {
        const stopObserving = observePreview(
          iframe,
          url,
          handleStatus,
          alreadyLoaded,
        );
        return () => {
          stopObserving();
          untrack?.();
        };
      }

      // Preview mode only shows the iframe once the card asks for it.
      const handleLoad = () => handleStatus("loaded");
      iframe.addEventListener("load", handleLoad);
      if (alreadyLoaded) handleStatus("loaded");
      else iframe.src = url;
      return () => {
        iframe.removeEventListener("load", handleLoad);
        untrack?.();
      };
    },
    [url, live],
  );

  const handleRetry = useCallback(() => {
    if (iframeRef.current) retryPreview(iframeRef.current);
  }, []);

  return (
    <div
      className="bookmark-iframe-frame"
      data-preview={live ? undefined : ""}
      aria-busy={showSite && status === "loading"}
    >
      {!live &&
        (shot ? (
          <div className="bookmark-site-shot bg-muted">
            {/* Drawn at the scale the live site is shown at, from its top
						    centre, so it matches the site 1:1. A shot from another
						    window width or layout may leave a gap or crop the sides;
						    it is retaken the next time the site shows live. */}
            <img
              src={getSiteShotSrc(shot)}
              alt=""
              decoding="async"
              loading="lazy"
              draggable={false}
              style={{
                width: `calc(${shot.siteWidth}px * var(--site-scale))`,
              }}
              className="absolute top-0 left-1/2 h-auto max-w-none -translate-x-1/2 select-none"
            />
          </div>
        ) : (
          <div className="bookmark-iframe-cover bg-muted">
            {siteLive ? (
              <SiteLoading className="size-full p-4" />
            ) : (
              <SiteHoverHint className="size-full p-4" />
            )}
          </div>
        ))}
      {showSite && (
        <iframe
          key="site"
          ref={setIframeRef}
          className={cn(
            "bookmark-iframe transition-opacity duration-300 select-none",
            !isLoaded && "opacity-0",
          )}
          title={title || url}
          tabIndex={-1}
        />
      )}
      {live && (
        <div
          className={cn(
            "bookmark-iframe-cover bg-muted transition-opacity duration-300",
            isLoaded && "pointer-events-none opacity-0",
          )}
        >
          {!isLoaded && (
            <SiteLoading
              failed={status === "error"}
              onRetry={handleRetry}
              className="size-full p-4"
            />
          )}
        </div>
      )}
    </div>
  );
});
