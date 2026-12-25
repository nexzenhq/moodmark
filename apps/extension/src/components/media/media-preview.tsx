import { useState, type SyntheticEvent } from "react";
import { ImageOff, Play, SquareArrowOutUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMediaSrc } from "@/hooks/use-media-src";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types";

type MediaPreviewProps = {
  item: MediaItem;
  /** Card: muted video that plays on hover. Lightbox: full size, controls. */
  variant: "card" | "lightbox";
  /** Load the bytes or the link. Cards wait until they near the viewport. */
  active?: boolean;
  /** The size the image or video turned out to have once loaded. */
  onNaturalSize?: (width: number, height: number) => void;
  className?: string;
};

/** Aspect ratio from the saved size, so cards keep their height while loading. */
const aspectRatioOf = (item: MediaItem) =>
  item.width && item.height ? `${item.width} / ${item.height}` : undefined;

const handlePlay = (event: SyntheticEvent<HTMLVideoElement>) => {
  void event.currentTarget.play().catch(() => undefined);
};

const handlePause = (event: SyntheticEvent<HTMLVideoElement>) => {
  event.currentTarget.pause();
};

/**
 * The image or video of a saved item, with a placeholder when its link no
 * longer loads that offers to open the page it came from.
 */
export const MediaPreview = ({
  item,
  variant,
  active = true,
  onNaturalSize,
  className,
}: MediaPreviewProps) => {
  const src = useMediaSrc(item, active);
  const [failedSrc, setFailedSrc] = useState<string>();
  const [loadedSrc, setLoadedSrc] = useState<string>();
  const isCard = variant === "card";
  const aspectRatio = aspectRatioOf(item);

  const showVideo = item.kind === "video" && Boolean(item.url);
  const imageSrc = item.kind === "video" ? item.posterUrl : src;
  const currentSrc = showVideo ? item.url : imageSrc;
  const broken = !currentSrc || failedSrc === currentSrc;
  const handleError = () => setFailedSrc(currentSrc);
  // The saved size only holds the card's height while loading. Once loaded
  // the real size wins, so a wrong saved size can never stretch the media.
  const sizeStyle =
    isCard && loadedSrc !== currentSrc ? { aspectRatio } : undefined;
  const handleImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    setLoadedSrc(currentSrc);
    if (naturalWidth && naturalHeight)
      onNaturalSize?.(naturalWidth, naturalHeight);
  };
  const handleVideoMetadata = (event: SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth, videoHeight } = event.currentTarget;
    setLoadedSrc(currentSrc);
    if (videoWidth && videoHeight) onNaturalSize?.(videoWidth, videoHeight);
  };

  if (!active || (item.stored && src === undefined)) {
    return (
      <div
        className={cn("w-full animate-pulse bg-muted", className)}
        style={{ aspectRatio: aspectRatio ?? "4 / 3" }}
      />
    );
  }

  if (broken) {
    return (
      <BrokenMedia
        pageUrl={item.pageUrl}
        aspectRatio={isCard ? aspectRatio : undefined}
        className={isCard ? className : "w-[min(80vw,480px)]"}
      />
    );
  }

  if (showVideo) {
    return (
      <div className="relative">
        <video
          src={item.url}
          poster={item.posterUrl}
          muted={isCard}
          loop={isCard}
          playsInline
          controls={!isCard}
          autoPlay={!isCard}
          preload="metadata"
          onError={handleError}
          onLoadedMetadata={handleVideoMetadata}
          onMouseEnter={isCard ? handlePlay : undefined}
          onMouseLeave={isCard ? handlePause : undefined}
          className={cn("block h-auto w-full object-cover", className)}
          style={sizeStyle}
        />
        {isCard && <VideoBadge />}
      </div>
    );
  }

  return (
    <div className="relative">
      <img
        src={imageSrc}
        alt={item.title}
        loading={isCard ? "lazy" : undefined}
        decoding="async"
        draggable={false}
        onError={handleError}
        onLoad={handleImageLoad}
        className={cn(
          "block h-auto w-full object-cover select-none",
          className,
        )}
        style={sizeStyle}
      />
      {isCard && item.kind === "video" && <VideoBadge />}
    </div>
  );
};

const VideoBadge = () => (
  <span className="pointer-events-none absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
    <Play className="size-3 fill-current" />
    <span className="sr-only">Video</span>
  </span>
);

type BrokenMediaProps = {
  pageUrl?: string;
  aspectRatio?: string;
  className?: string;
};

const BrokenMedia = ({ pageUrl, aspectRatio, className }: BrokenMediaProps) => (
  <div
    className={cn(
      "flex w-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center",
      className,
    )}
    style={{ aspectRatio: aspectRatio ?? "4 / 3" }}
  >
    <ImageOff className="size-6 text-muted-foreground" />
    <p className="text-sm text-muted-foreground">This link no longer loads.</p>
    {pageUrl && (
      <Button asChild size="sm" variant="secondary">
        <a
          href={pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
        >
          <SquareArrowOutUpRight data-icon="inline-start" />
          Open the page
        </a>
      </Button>
    )}
  </div>
);
