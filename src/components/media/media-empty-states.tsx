import type { ReactNode } from "react";
import {
  ClipboardPaste,
  EyeOff,
  FileImage,
  Film,
  ImageIcon,
  MousePointerClick,
  SearchX,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { isMac } from "@/lib/platform";
import { cn } from "@/lib/utils";

/**
 * Big actions, like the Moodmarks empty board's buttons. The icon side is a
 * little tighter than the text side, which reads as even.
 */
export const EMPTY_ACTION_CLASS =
  "h-11 gap-2 px-5 text-sm has-data-[icon=inline-start]:pl-4 has-data-[icon=inline-end]:pr-4 [&_svg:not([class*='size-'])]:size-4.5";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** A centred message over the board: icon, heading, one line, then actions. */
export const EmptyState = ({
  icon: Icon,
  title,
  description,
  children,
  className,
}: EmptyStateProps) => (
  <div
    className={cn(
      "absolute inset-0 flex items-center justify-center p-6",
      className,
    )}
  >
    <div className="flex w-full max-w-3xl flex-col items-center gap-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
        <Icon className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        {/* One line each on wide screens; they wrap only when they must. */}
        <h1 className="font-instrument text-5xl leading-none italic sm:whitespace-nowrap">
          {title}
          <span className="font-extrabold text-primary">.</span>
        </h1>
        <p className="max-w-full text-sm text-muted-foreground sm:truncate">
          {description}
        </p>
      </div>
      <div className="flex w-full flex-col items-center gap-6">{children}</div>
    </div>
  </div>
);

type HintProps = { icon: LucideIcon; title: string; children: ReactNode };

const Hint = ({ icon: Icon, title, children }: HintProps) => (
  <li className="flex items-start gap-3 text-left">
    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
      <Icon className="size-4" />
    </span>
    <span className="flex flex-col gap-0.5">
      <span className="text-sm font-semibold text-foreground">{title}</span>
      <span className="text-xs text-muted-foreground">{children}</span>
    </span>
  </li>
);

/** The ways to save something, as a short scannable list. */
export const SaveHints = ({ kind }: { kind?: "image" | "video" }) => (
  <ul className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-border bg-card/40 p-4">
    <Hint icon={MousePointerClick} title="Right-click on any page">
      Choose “Save to Moodmark” on {kind ? `a ${kind}` : "an image or video"}.
    </Hint>
    {kind !== "video" && (
      <>
        <Hint icon={ClipboardPaste} title="Paste here">
          <KbdGroup>
            <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
            <Kbd>V</Kbd>
          </KbdGroup>{" "}
          a copied image or screenshot on this board.
        </Hint>
        <Hint icon={Upload} title="Drop files here">
          Drag images from your computer onto this board.
        </Hint>
      </>
    )}
  </ul>
);

type HiddenKindsStateProps = {
  onShowImages: () => void;
  onShowVideos: () => void;
};

/** Both kinds are switched off in the eye menu. */
export const HiddenKindsState = ({
  onShowImages,
  onShowVideos,
}: HiddenKindsStateProps) => (
  <EmptyState
    icon={EyeOff}
    title="Images & videos are hidden"
    description="Both are switched off in the eye menu."
  >
    <div className="flex flex-wrap justify-center gap-3">
      <Button
        variant="secondary"
        className={EMPTY_ACTION_CLASS}
        onClick={onShowImages}
      >
        <ImageIcon data-icon="inline-start" />
        Show images
      </Button>
      <Button
        variant="secondary"
        className={EMPTY_ACTION_CLASS}
        onClick={onShowVideos}
      >
        <Film data-icon="inline-start" />
        Show videos
      </Button>
      <Button
        className={EMPTY_ACTION_CLASS}
        onClick={() => {
          onShowImages();
          onShowVideos();
        }}
      >
        Show both
      </Button>
    </div>
  </EmptyState>
);

type MissingKindStateProps = {
  /** The kind that is shown but has nothing saved. */
  kind: "image" | "video";
  onShowOther: () => void;
};

/** Only one kind is shown, and none of that kind is saved yet. */
export const MissingKindState = ({
  kind,
  onShowOther,
}: MissingKindStateProps) => {
  const other = kind === "image" ? "videos" : "images";
  return (
    <EmptyState
      icon={kind === "image" ? FileImage : Film}
      title={`No ${kind}s yet`}
      description={`You have saved ${other}, but they're hidden in the eye menu.`}
    >
      <SaveHints kind={kind} />
      <Button
        variant="secondary"
        className={EMPTY_ACTION_CLASS}
        onClick={onShowOther}
      >
        {kind === "image" ? (
          <Film data-icon="inline-start" />
        ) : (
          <ImageIcon data-icon="inline-start" />
        )}
        Show {other}
      </Button>
    </EmptyState>
  );
};

type NoMatchesStateProps = {
  query: string;
  filtered: boolean;
  onClearSearch: () => void;
  onClearFilters: () => void;
};

/** Saved media exists, but the search or tag filters match none of it. */
export const NoMatchesState = ({
  query,
  filtered,
  onClearSearch,
  onClearFilters,
}: NoMatchesStateProps) => (
  <EmptyState
    icon={SearchX}
    title="Nothing matches"
    description={
      query.trim()
        ? `Nothing saved matches “${query.trim()}”${filtered ? " with these filters" : ""}.`
        : "Nothing saved matches the tag or favourite filters."
    }
  >
    <div className="flex flex-wrap justify-center gap-3">
      {query.trim() && (
        <Button
          variant="secondary"
          className={EMPTY_ACTION_CLASS}
          onClick={onClearSearch}
        >
          Clear search
        </Button>
      )}
      {filtered && (
        <Button
          variant="secondary"
          className={EMPTY_ACTION_CLASS}
          onClick={onClearFilters}
        >
          Clear filters
        </Button>
      )}
    </div>
  </EmptyState>
);
