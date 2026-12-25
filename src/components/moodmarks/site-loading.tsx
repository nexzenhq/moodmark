import { MousePointer2, Play, RotateCw } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SiteLoadingProps = {
  /** The site never loaded: show the error and, with `onRetry`, a retry button. */
  failed?: boolean;
  onRetry?: () => void;
  /** The shimmering text under Moody. */
  caption?: string;
  className?: string;
};

/**
 * Stands in for a site preview until it loads: Moody floats above a
 * shimmering caption. Shared by the board cards and the edit preview.
 *
 * Animated with CSS, not motion: a board can show dozens of these at once,
 * and the browser skips CSS animations in parked previews.
 */
export const SiteLoading = ({
  failed = false,
  onRetry,
  caption = "grabbing the site for you...",
  className,
}: SiteLoadingProps) => (
  <div
    role="status"
    className={cn(
      "flex flex-col items-center justify-center gap-4 text-center",
      className,
    )}
  >
    {/* Cut-out eyes show the card through, so they always match it. */}
    <Logo
      eyes="cutout"
      className={cn(
        "size-20 text-secondary",
        !failed && "motion-safe:animate-moody-float",
      )}
    />
    {failed ? (
      <>
        <p className="text-sm text-muted-foreground">
          couldn&apos;t grab this site
        </p>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            <RotateCw data-icon="inline-start" />
            Retry
          </Button>
        )}
      </>
    ) : (
      // A light band in a wider gradient, swept left to right across the text.
      <p className="max-w-full truncate bg-[linear-gradient(110deg,var(--muted-foreground)_40%,var(--foreground)_50%,var(--muted-foreground)_60%)] bg-[length:250%_100%] bg-clip-text text-sm text-transparent motion-safe:animate-caption-sweep">
        {caption}
      </p>
    )}
  </div>
);

/**
 * Static mode's stand-in for a site with no screenshot or og:image yet.
 * Nothing loads until the card is hovered or focused, so it says so instead
 * of showing a loading state.
 */
export const SiteHoverHint = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "flex flex-col items-center justify-center gap-4 text-center",
      className,
    )}
  >
    <MousePointer2 className="size-9 fill-current text-muted-foreground motion-safe:animate-moody-float" />
    {/* Three steps down in weight and opacity: action, why, how to change it. */}
    <div className="flex flex-col items-center gap-1">
      <p className="text-sm font-medium text-foreground/85">
        Hover to load this site
      </p>
      <p className="text-xs text-foreground/55">Static mode is on</p>
      <p className="mt-1 flex flex-wrap items-center justify-center gap-1 text-xs text-foreground/40">
        Turn on
        <span className="inline-flex items-center gap-1 rounded-md bg-foreground/10 px-1.5 py-0.5 font-medium text-foreground/60">
          <Play className="size-3 fill-current" aria-hidden />
          Live Preview
        </span>
        in the nav to load every site
      </p>
    </div>
  </div>
);
