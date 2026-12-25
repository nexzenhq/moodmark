import {
  useEffect,
  useState,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { Check, GripVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { countByTag } from "@/components/moodmarks/filters";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStorageRevision } from "@/hooks/use-storage-change";
import {
  addTag,
  getBookmarks,
  getTags,
  removeTag,
  renameTag,
  reorderTags,
} from "@/lib/bookmarks/storage";
import { hasTag, replaceTagName, tagsMatch } from "@/lib/bookmarks/tags";
import { setDefaultOpenTags } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { SettingsCard, SettingsSection } from "./settings-section";

const BOOKMARK_STORAGE_KEYS = ["moodmark_bookmarks"];

const moveTag = (list: string[], tag: string, toIndex: number) => {
  const fromIndex = list.indexOf(tag);
  if (fromIndex === -1 || fromIndex === toIndex) return list;
  if (toIndex < 0 || toIndex >= list.length) return list;
  const next = list.filter((item) => item !== tag);
  next.splice(toIndex, 0, tag);
  return next;
};

type TagListSettingsProps = {
  tags: string[];
  defaultTags: string[];
  onTagsChange: (tags: string[]) => void;
  onDefaultTagsChange: (tags: string[]) => void;
};

export const TagListSettings = ({
  tags,
  defaultTags,
  onTagsChange,
  onDefaultTagsChange,
}: TagListSettingsProps) => {
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [deletingTag, setDeletingTag] = useState<string | null>(null);
  const [deleteAffectedCount, setDeleteAffectedCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const [counts, setCounts] = useState<Record<string, number>>({});
  // Counts must follow imports, resets, and saves made from the popup.
  const bookmarksRevision = useStorageRevision(BOOKMARK_STORAGE_KEYS);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- reads bookmarks from storage when tags or the library change
  useEffect(() => {
    let cancelled = false;
    void getBookmarks().then((bookmarks) => {
      if (cancelled) return;
      setCounts(countByTag(tags, bookmarks));
    });
    return () => {
      cancelled = true;
    };
  }, [tags, bookmarksRevision]);

  const [draggingTag, setDraggingTag] = useState<string | null>(null);
  const [dragOrder, setDragOrder] = useState<string[] | null>(null);
  const orderedTags = dragOrder ?? tags;

  const saveTagOrder = (next: string[]) => {
    if (next === tags) return;
    onTagsChange(next);
    void reorderTags(next);
  };

  const handleDragStart = (event: DragEvent<HTMLLIElement>, tag: string) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", tag);
    setDraggingTag(tag);
    setDragOrder(tags);
  };

  const handleDragOverTag = (tag: string) => {
    if (!draggingTag || tag === draggingTag) return;
    setDragOrder((current) => {
      const list = current ?? tags;
      return moveTag(list, draggingTag, list.indexOf(tag));
    });
  };

  const handleDragOverList = (event: DragEvent<HTMLUListElement>) => {
    if (!draggingTag) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (event: DragEvent<HTMLUListElement>) => {
    if (!draggingTag) return;
    event.preventDefault();
    if (dragOrder) saveTagOrder(dragOrder);
  };

  // Fires after drop, and alone when the drag is cancelled.
  const handleDragEnd = () => {
    setDraggingTag(null);
    setDragOrder(null);
  };

  const handleReorderKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    tag: string,
  ) => {
    const step =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? 1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    saveTagOrder(moveTag(tags, tag, tags.indexOf(tag) + step));
  };

  const handleBeginEdit = (tag: string) => {
    setEditingTag(tag);
    setTagDraft(tag);
  };

  const handleCancelEdit = () => setEditingTag(null);

  const handleBeginDelete = async (tag: string) => {
    const bookmarks = await getBookmarks();
    setDeleteAffectedCount(
      bookmarks.filter((bookmark) => hasTag(bookmark.tags, tag)).length,
    );
    setDeletingTag(tag);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTag) return;
    setBusy(true);
    try {
      await removeTag(deletingTag);
      const nextTags = tags.filter((tag) => !tagsMatch(tag, deletingTag));
      const nextDefaults = defaultTags.filter(
        (tag) => !tagsMatch(tag, deletingTag),
      );
      await setDefaultOpenTags(nextDefaults);
      onTagsChange(nextTags);
      onDefaultTagsChange(nextDefaults);
      setDeletingTag(null);
      toast.success(`Deleted “${deletingTag}”.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTagName = async () => {
    if (!editingTag) return;
    const next = tagDraft.trim();
    if (!next || next === editingTag) {
      setEditingTag(null);
      return;
    }

    await renameTag(editingTag, next);
    const nextTags = await getTags();
    const nextDefaults = replaceTagName(defaultTags, editingTag, next);
    await setDefaultOpenTags(nextDefaults);
    onTagsChange(nextTags);
    onDefaultTagsChange(nextDefaults);
    setEditingTag(null);
    toast.success(`Renamed tag to “${next}”.`);
  };

  const handleAddTag = async (tag: string) => {
    await addTag(tag);
    onTagsChange(await getTags());
    toast.success(`Added “${tag}”.`);
  };

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") void handleSaveTagName();
    if (event.key === "Escape") handleCancelEdit();
  };

  return (
    <>
      <SettingsSection
        title="Your tags"
        description="Organize the library - Drag tags to reorder them, rename them in place or remove them from every moodmark."
        note="Deleting a tag cannot be undone"
      >
        <SettingsCard>
          {/* Drag to reorder is a pointer-only shortcut on top of the list. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
          <ul
            className="-mr-2 grid max-h-80 grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-1.5 overflow-y-auto pr-2"
            onDragOver={handleDragOverList}
            onDrop={handleDrop}
          >
            {orderedTags.map((tag) => {
              const editing = editingTag === tag;

              return (
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- pointer-only drag reorder
                <li
                  key={tag}
                  draggable={!editing}
                  onDragStart={(event) => handleDragStart(event, tag)}
                  onDragEnter={() => handleDragOverTag(tag)}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    "flex h-10 items-center gap-0.5 rounded-lg bg-[#d1cfc0]/10 pr-1.5 pl-1 text-sm transition-colors",
                    editing && "bg-[#f76f53]/25 pl-3 text-[#f76f53]",
                    draggingTag === tag && "opacity-40",
                  )}
                >
                  {editing ? (
                    <>
                      <input
                        value={tagDraft}
                        autoFocus
                        aria-label={`Rename tag ${tag}`}
                        className="h-full flex-1"
                        onChange={(event) => setTagDraft(event.target.value)}
                        onKeyDown={handleDraftKeyDown}
                      />
                      <RowButton
                        aria-label="Save tag name"
                        onClick={() => void handleSaveTagName()}
                      >
                        <Check />
                      </RowButton>
                      <RowButton
                        aria-label="Cancel editing"
                        onClick={handleCancelEdit}
                      >
                        <X />
                      </RowButton>
                    </>
                  ) : (
                    <>
                      <RowButton
                        aria-label={`Reorder ${tag}. Drag, or use the arrow keys to move it`}
                        className="w-4 cursor-grab opacity-40 active:cursor-grabbing"
                        onKeyDown={(event) => handleReorderKeyDown(event, tag)}
                      >
                        <GripVertical />
                      </RowButton>
                      <span className="truncate">{tag}</span>
                      <span
                        className="mr-auto pl-1 text-xs tabular-nums opacity-50"
                        aria-label={`${counts[tag] ?? 0} moodmarks`}
                      >
                        {counts[tag] ?? 0}
                      </span>
                      <RowButton
                        aria-label={`Rename ${tag}`}
                        onClick={() => handleBeginEdit(tag)}
                      >
                        <Pencil />
                      </RowButton>
                      <RowButton
                        aria-label={`Delete ${tag}`}
                        className="hover:bg-destructive/25"
                        onClick={() => void handleBeginDelete(tag)}
                      >
                        <Trash2 />
                      </RowButton>
                    </>
                  )}
                </li>
              );
            })}
            <AddTagChip tags={tags} onAdd={handleAddTag} />
          </ul>
        </SettingsCard>
      </SettingsSection>

      <Dialog
        open={deletingTag !== null}
        onOpenChange={(open) => !open && setDeletingTag(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{deletingTag}”?</DialogTitle>
            <DialogDescription>
              This removes the tag from {deleteAffectedCount} moodmark
              {deleteAffectedCount === 1 ? "" : "s"}. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeletingTag(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => void handleConfirmDelete()}
            >
              Delete tag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const AddTagChip = ({
  tags,
  onAdd,
}: {
  tags: string[];
  onAdd: (tag: string) => Promise<void>;
}) => {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const handleClose = () => {
    setAdding(false);
    setDraft("");
  };

  const handleSubmit = async () => {
    const next = draft.trim();
    if (!next) {
      handleClose();
      return;
    }
    if (hasTag(tags, next)) {
      toast.error(`“${next}” already exists.`);
      return;
    }
    await onAdd(next);
    // Stay open so several tags can be added in a row.
    setDraft("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") void handleSubmit();
    if (event.key === "Escape") handleClose();
  };

  if (!adding) {
    return (
      <li>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex h-10 w-full items-center gap-2 rounded-lg border border-dashed border-[#d1cfc0]/35 px-3 text-sm text-[#d1cfc0]/70 transition-colors outline-none hover:border-[#f76f53]/60 hover:bg-[#f76f53]/10 hover:text-[#f76f53] focus-visible:ring-2 focus-visible:ring-[#d1cfc0]/35"
        >
          <Plus className="size-3.5 shrink-0" />
          Add tag
        </button>
      </li>
    );
  }

  return (
    <li className="flex h-10 items-center gap-0.5 rounded-lg border border-dashed border-[#f76f53]/60 bg-[#f76f53]/10 pr-1.5 pl-3 text-sm text-[#f76f53]">
      <input
        value={draft}
        autoFocus
        placeholder="New tag"
        aria-label="New tag name"
        className="h-full flex-1 placeholder:text-[#f76f53]/50"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <RowButton aria-label="Add tag" onClick={() => void handleSubmit()}>
        <Check />
      </RowButton>
      <RowButton aria-label="Cancel adding tag" onClick={handleClose}>
        <X />
      </RowButton>
    </li>
  );
};

const RowButton = ({ className, ...props }: ComponentProps<typeof Button>) => (
  <Button
    size="icon-sm"
    variant="ghost"
    className={cn(
      "text-inherit opacity-70 hover:bg-[#d1cfc0]/15 hover:text-inherit hover:opacity-100 focus-visible:opacity-100 dark:hover:bg-[#d1cfc0]/15",
      className,
    )}
    {...props}
  />
);
