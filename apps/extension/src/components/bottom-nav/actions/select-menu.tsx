import { useCallback, useMemo, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  NavPopover,
  NavPopoverAnchor,
  NavPopoverContent,
  NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import { MousePointer2, Download, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { offerDeleteUndo } from "@/lib/bookmarks/delete-undo";
import {
  downloadBookmarksJson,
  getBookmarks,
  removeBookmarks,
} from "@/lib/bookmarks/storage";
import {
  $boardSelectedIds,
  $boardVisibleIds,
  setBoardSelectedIds,
  toggleBoardSelectAll,
} from "@/stores/board";
import { $selectMenuOpen, setSelectMenuOpen } from "@/stores/nav";

type SelectMenuProps = {
  className?: string;
};

/** Bulk select on the Moodmarks board: export or delete moodmarks. */
export function SelectMenu({ className }: SelectMenuProps) {
  const selectedIds = useStore($boardSelectedIds);
  const visibleIds = useStore($boardVisibleIds);

  const exportSelected = async (ids: string[]) => {
    const selected = new Set(ids);
    const bookmarks = (await getBookmarks()).filter((bookmark) =>
      selected.has(bookmark.id),
    );
    if (bookmarks.length === 0) return false;
    downloadBookmarksJson(bookmarks);
    return true;
  };

  const deleteSelected = async (ids: string[]) => {
    const all = await getBookmarks();
    const idSet = new Set(ids);
    const deleted = all.filter((bookmark) => idSet.has(bookmark.id));
    await removeBookmarks(ids);
    setBoardSelectedIds([]);
    offerDeleteUndo({
      bookmarks: deleted,
      previousOrder: all.map((bookmark) => bookmark.id),
      selectedIds: ids,
      message: `Deleted ${ids.length} moodmark${ids.length === 1 ? "" : "s"}.`,
    });
  };

  return (
    <SelectionMenu
      noun="Moodmark"
      pluralNoun="Moodmarks"
      selectedIds={selectedIds}
      visibleIds={visibleIds}
      onToggleSelectAll={toggleBoardSelectAll}
      exportSelected={exportSelected}
      deleteSelected={deleteSelected}
      className={className}
    />
  );
}

type SelectionMenuProps = {
  /** What is selected, e.g. "Moodmark" / "Moodmarks". */
  noun: string;
  pluralNoun: string;
  selectedIds: string[];
  visibleIds: string[];
  onToggleSelectAll: () => void;
  /** Downloads the selection; false when none of it exists any more. */
  exportSelected: (ids: string[]) => Promise<boolean>;
  /** Deletes the selection, offering Undo. */
  deleteSelected: (ids: string[]) => Promise<void>;
  className?: string;
};

type BusyAction = "export" | "delete";

const padCount = (count: number) => String(count).padStart(2, "0");

/** The bulk select popover over the nav, shared by the boards. */
export function SelectionMenu({
  noun,
  pluralNoun,
  selectedIds,
  visibleIds,
  onToggleSelectAll,
  exportSelected,
  deleteSelected,
  className,
}: SelectionMenuProps) {
  const open = useStore($selectMenuOpen);
  const lowerNoun = (count: number) =>
    (count === 1 ? noun : pluralNoun).toLowerCase();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [navElement, setNavElement] = useState<HTMLElement | null>(null);
  const setTriggerRef = useCallback((element: HTMLButtonElement | null) => {
    triggerRef.current = element;
    setNavElement(element?.closest("nav") ?? null);
  }, []);
  const navAnchorRef = useMemo(
    () => ({
      current: {
        getBoundingClientRect: () => {
          const rect = navElement?.getBoundingClientRect() ?? new DOMRect();

          return new DOMRect(rect.left + rect.width / 2, rect.top, 0, 0);
        },
      },
    }),
    [navElement],
  );
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState<BusyAction | null>(null);

  const selectedCount = selectedIds.length;
  const visibleCount = visibleIds.length;
  const allSelected =
    visibleCount > 0 &&
    selectedCount === visibleCount &&
    visibleIds.every((id) => selectedIds.includes(id));

  const handleExport = async () => {
    if (selectedCount === 0 || busy) {
      if (selectedCount === 0) toast.error(`Select ${lowerNoun(2)} first.`);
      return;
    }

    setBusy("export");
    try {
      if (!(await exportSelected([...selectedIds])))
        toast.error(`Select ${lowerNoun(2)} first.`);
    } catch (cause) {
      console.error(`Could not export selected ${lowerNoun(2)}.`, cause);
      toast.error(`Could not export selected ${lowerNoun(2)}.`);
    } finally {
      setTimeout(() => setBusy(null), 400);
    }
  };

  const handleDelete = async () => {
    if (selectedCount === 0 || busy) return;

    setBusy("delete");
    try {
      await deleteSelected([...selectedIds]);
      setDeleteOpen(false);
    } catch (cause) {
      console.error(`Could not delete selected ${lowerNoun(2)}.`, cause);
      toast.error(`Could not delete selected ${lowerNoun(2)}.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <NavPopover
        modal={false}
        open={open}
        onOpenChange={(next) => {
          if (!next && deleteOpen) return;
          setSelectMenuOpen(next);
        }}
      >
        {navElement && <NavPopoverAnchor virtualRef={navAnchorRef} />}
        <NavPopoverTrigger asChild>
          <NavButton
            ref={setTriggerRef}
            active={open}
            aria-label={`Select ${lowerNoun(2)}`}
            className={cn("size-8", className)}
          >
            <MousePointer2 className={cn("size-4", open && "fill-current")} />
            <span className="sr-only">Select {lowerNoun(2)}</span>
          </NavButton>
        </NavPopoverTrigger>
        <NavPopoverContent
          onInteractOutside={(event) => {
            const target = event.target as Node;
            if (triggerRef.current?.contains(target)) return;
            event.preventDefault();
          }}
          onFocusOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => {
            if (deleteOpen) event.preventDefault();
          }}
          side="top"
          align="center"
          sideOffset={15}
          className="w-fit py-1.5 pr-2"
        >
          <div className="flex items-center justify-center gap-2">
            <div>
              <p className="text-xs font-medium opacity-75">Selected</p>
              <h3 className="-mt-[1px] flex w-[105px] gap-1 text-sm font-semibold">
                <div className="w-[22px] text-center font-bold text-primary">
                  {padCount(selectedCount)}
                </div>{" "}
                {selectedCount === 1 ? noun : pluralNoun}
              </h3>
            </div>
            <div className="flex gap-1">
              <Field>
                <NavButton
                  asChild
                  className="h-9 w-[115px]! cursor-pointer gap-1.5 px-2.5"
                  active={allSelected}
                  disabled={visibleCount === 0}
                >
                  <FieldLabel
                    onClick={(event) => {
                      event.preventDefault();
                      if (visibleCount === 0) return;
                      onToggleSelectAll();
                    }}
                  >
                    <Checkbox
                      checked={allSelected}
                      className="pointer-events-none border-none dark:bg-foreground/20"
                      tabIndex={-1}
                      aria-hidden
                    />
                    {allSelected ? "Unselect All" : "Select All"}
                  </FieldLabel>
                </NavButton>
              </Field>

              <NavButton
                className="h-9 gap-1.5 px-2.5"
                disabled={selectedCount === 0 || busy !== null}
                onClick={() => void handleExport()}
              >
                {busy === "export" ? (
                  <Spinner className="size-4.5" />
                ) : (
                  <Download className="size-4.5 rotate-180" />
                )}
                Export
              </NavButton>
              <NavButton
                className="h-9 gap-1.5 px-2.5 shadow dark:bg-[#6c2227]/80 dark:text-destructive"
                disabled={selectedCount === 0 || busy !== null}
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-4.5" />
                Delete
              </NavButton>
            </div>
          </div>
        </NavPopoverContent>
      </NavPopover>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Trash2 className="size-4.5" />
              Delete {selectedCount} {lowerNoun(selectedCount)}?
            </DialogTitle>
            <DialogDescription>
              You can undo from the toast for a few seconds. Export first if you
              want a backup.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={busy !== null}
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy !== null || selectedCount === 0}
              onClick={() => void handleDelete()}
            >
              {busy === "delete" && <Spinner data-icon="inline-start" />}
              Yes, delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
