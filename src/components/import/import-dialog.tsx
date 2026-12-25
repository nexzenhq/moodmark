import { useMemo, useState, type ReactNode } from "react";
import { useStore } from "@nanostores/react";
import { Film, ImageIcon, Shapes } from "lucide-react";
import { toast } from "sonner";
import { hostOf, mediaLabel } from "@/components/media/filters";
import { SiteFavicon } from "@/components/moodmarks/site-favicon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { applyImport, describeImport } from "@/lib/backup/import";
import { cn } from "@/lib/utils";
import {
  $importDraft,
  $importOpen,
  setImportOpen,
  type ImportDraft,
} from "@/stores/import";

export const ImportDialog = () => {
  const draft = useStore($importDraft);
  if (!draft) return null;
  // Keyed so the selection resets for every newly opened file.
  return <ImportDialogContent key={draft.id} draft={draft} />;
};

const TITLES: Record<ImportDraft["kind"], string> = {
  bookmarks: "Choose moodmarks to import",
  media: "Choose images & videos to import",
  backup: "Choose what to restore",
};

const toggleId = (current: Set<string>, id: string, checked: boolean) => {
  const next = new Set(current);
  if (checked) next.add(id);
  else next.delete(id);
  return next;
};

const ImportDialogContent = ({ draft }: { draft: ImportDraft }) => {
  const open = useStore($importOpen);
  const {
    bookmarks,
    media,
    canvases,
    existingIds,
    existingMediaIds,
    existingCanvasIds,
  } = draft;
  const isBackup = draft.kind === "backup";
  const [busy, setBusy] = useState(false);

  const availableBookmarkIds = useMemo(
    () =>
      bookmarks.filter(({ id }) => !existingIds.has(id)).map(({ id }) => id),
    [bookmarks, existingIds],
  );
  const availableMediaIds = useMemo(
    () =>
      media.filter(({ id }) => !existingMediaIds.has(id)).map(({ id }) => id),
    [media, existingMediaIds],
  );
  const availableCanvasIds = useMemo(
    () =>
      canvases
        .map(({ board }) => board.id)
        .filter((id) => !existingCanvasIds.has(id)),
    [canvases, existingCanvasIds],
  );
  const [selectedBookmarkIds, setSelectedBookmarkIds] = useState(
    () => new Set(availableBookmarkIds),
  );
  const [selectedMediaIds, setSelectedMediaIds] = useState(
    () => new Set(availableMediaIds),
  );
  const [selectedCanvasIds, setSelectedCanvasIds] = useState(
    () => new Set(availableCanvasIds),
  );
  // Backup files: whole sections can be left out.
  const [includeBookmarks, setIncludeBookmarks] = useState(true);
  const [includeMedia, setIncludeMedia] = useState(true);
  const [includeCanvases, setIncludeCanvases] = useState(true);

  const bookmarkSelection = includeBookmarks
    ? selectedBookmarkIds
    : new Set<string>();
  const mediaSelection = includeMedia ? selectedMediaIds : new Set<string>();
  const canvasSelection = includeCanvases
    ? selectedCanvasIds
    : new Set<string>();
  const selectedCount =
    bookmarkSelection.size + mediaSelection.size + canvasSelection.size;
  const availableCount =
    availableBookmarkIds.length +
    availableMediaIds.length +
    availableCanvasIds.length;
  const total = bookmarks.length + media.length + canvases.length;

  const handleSelectAll = () => {
    setSelectedBookmarkIds(new Set(availableBookmarkIds));
    setSelectedMediaIds(new Set(availableMediaIds));
    setSelectedCanvasIds(new Set(availableCanvasIds));
  };

  const handleClear = () => {
    setSelectedBookmarkIds(new Set());
    setSelectedMediaIds(new Set());
    setSelectedCanvasIds(new Set());
  };

  const handleImport = async () => {
    setBusy(true);
    try {
      const summary = await applyImport(draft, {
        bookmarkIds: bookmarkSelection,
        mediaIds: mediaSelection,
        canvasIds: canvasSelection,
      });
      setImportOpen(false);
      toast.success(describeImport(summary));
    } catch (cause) {
      console.error("Could not import.", cause);
      toast.error("The file could not be imported.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setImportOpen}>
      <DialogContent className="max-h-[80svh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{TITLES[draft.kind]}</DialogTitle>
          <DialogDescription>
            {availableCount} new and {total - availableCount} already in your
            library.
            {draft.broken > 0 &&
              ` ${draft.broken} broken ${draft.broken === 1 ? "entry" : "entries"} will be skipped.`}
          </DialogDescription>
        </DialogHeader>
        {isBackup && (
          <div className="flex flex-wrap gap-4">
            <SectionToggle
              label="Moodmarks"
              count={availableBookmarkIds.length}
              checked={includeBookmarks}
              disabled={bookmarks.length === 0}
              onCheckedChange={setIncludeBookmarks}
            />
            <SectionToggle
              label="Media"
              count={availableMediaIds.length}
              checked={includeMedia}
              disabled={media.length === 0}
              onCheckedChange={setIncludeMedia}
            />
            {canvases.length > 0 && (
              <SectionToggle
                label="Canvases"
                count={availableCanvasIds.length}
                checked={includeCanvases}
                disabled={false}
                onCheckedChange={setIncludeCanvases}
              />
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleSelectAll}>
            Select all
          </Button>
          <Button size="sm" variant="ghost" onClick={handleClear}>
            Clear
          </Button>
          <span className="ml-auto text-xs text-muted-foreground">
            {selectedCount} selected
          </span>
        </div>
        <ScrollArea className="h-[min(50svh,420px)] rounded-xl border border-border">
          <div className="flex flex-col">
            {bookmarks.length > 0 && isBackup && (
              <SectionHeading off={!includeBookmarks}>Moodmarks</SectionHeading>
            )}
            {bookmarks.map((bookmark) => (
              <ImportRow
                key={bookmark.id}
                duplicate={existingIds.has(bookmark.id)}
                sectionOff={!includeBookmarks}
                checked={selectedBookmarkIds.has(bookmark.id)}
                onCheckedChange={(checked) =>
                  setSelectedBookmarkIds((current) =>
                    toggleId(current, bookmark.id, checked),
                  )
                }
                icon={
                  <SiteFavicon url={bookmark.url} favicon={bookmark.favicon} />
                }
                title={bookmark.title || bookmark.url}
                subtitle={bookmark.url}
                tags={bookmark.tags}
              />
            ))}
            {media.length > 0 && isBackup && (
              <SectionHeading off={!includeMedia}>
                Images & videos
              </SectionHeading>
            )}
            {media.map((item) => (
              <ImportRow
                key={item.id}
                duplicate={existingMediaIds.has(item.id)}
                sectionOff={!includeMedia}
                checked={selectedMediaIds.has(item.id)}
                onCheckedChange={(checked) =>
                  setSelectedMediaIds((current) =>
                    toggleId(current, item.id, checked),
                  )
                }
                icon={
                  item.kind === "video" ? (
                    <Film className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ImageIcon className="size-4 shrink-0 text-muted-foreground" />
                  )
                }
                title={mediaLabel(item)}
                subtitle={
                  item.stored
                    ? "Kept copy"
                    : hostOf(item.url) || hostOf(item.pageUrl) || item.url
                }
                tags={item.tags}
              />
            ))}
            {canvases.length > 0 && (
              <SectionHeading off={!includeCanvases}>Canvases</SectionHeading>
            )}
            {canvases.map(({ board, scene }) => (
              <ImportRow
                key={board.id}
                duplicate={existingCanvasIds.has(board.id)}
                sectionOff={!includeCanvases}
                checked={selectedCanvasIds.has(board.id)}
                onCheckedChange={(checked) =>
                  setSelectedCanvasIds((current) =>
                    toggleId(current, board.id, checked),
                  )
                }
                icon={
                  <Shapes className="size-4 shrink-0 text-muted-foreground" />
                }
                title={board.name}
                subtitle={`${scene.elements.length} ${scene.elements.length === 1 ? "element" : "elements"}`}
                tags={[]}
              />
            ))}
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setImportOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={busy || selectedCount === 0}
            onClick={() => void handleImport()}
          >
            Import {selectedCount || ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

type SectionToggleProps = {
  label: string;
  count: number;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

const SectionToggle = ({
  label,
  count,
  checked,
  disabled,
  onCheckedChange,
}: SectionToggleProps) => (
  <label
    className={cn(
      "flex cursor-pointer items-center gap-2 text-sm font-medium",
      disabled && "cursor-not-allowed opacity-45",
    )}
  >
    <Checkbox
      checked={checked && !disabled}
      disabled={disabled}
      onCheckedChange={(next) => onCheckedChange(next === true)}
    />
    {label}
    <span className="text-xs font-normal text-muted-foreground">
      {count} new
    </span>
  </label>
);

const SectionHeading = ({
  off,
  children,
}: {
  off: boolean;
  children: ReactNode;
}) => (
  <p
    className={cn(
      "border-b border-border bg-secondary/30 px-3 py-1.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase",
      off && "opacity-45",
    )}
  >
    {children}
  </p>
);

type ImportRowProps = {
  duplicate: boolean;
  /** Its section is unticked in a backup. */
  sectionOff: boolean;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  icon: ReactNode;
  title: string;
  subtitle: string;
  tags: string[];
};

const ImportRow = ({
  duplicate,
  sectionOff,
  checked,
  onCheckedChange,
  icon,
  title,
  subtitle,
  tags,
}: ImportRowProps) => {
  const disabled = duplicate || sectionOff;
  return (
    <label
      className={cn(
        "flex items-start gap-3 border-b border-border p-3 last:border-b-0",
        disabled
          ? "cursor-not-allowed opacity-45"
          : "cursor-pointer hover:bg-secondary/40",
      )}
    >
      <Checkbox
        checked={checked && !disabled}
        disabled={disabled}
        onCheckedChange={(next) => onCheckedChange(next === true)}
      />
      {icon}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{title}</span>
          {duplicate && (
            <span className="shrink-0 text-[10px] font-medium text-muted-foreground uppercase">
              Already imported
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {subtitle}
        </span>
        {tags.length > 0 && (
          <span className="mt-1 block truncate text-[11px] text-muted-foreground">
            {tags.join(" · ")}
          </span>
        )}
      </span>
    </label>
  );
};
