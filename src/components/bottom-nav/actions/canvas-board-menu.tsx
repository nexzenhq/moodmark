import { useState, type FormEvent } from "react";
import { useStore } from "@nanostores/react";
import {
  Copy,
  FilePlus2,
  Palette,
  PencilLine,
  SquareDashed,
  Tags,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  NavDropdown,
  NavDropdownAnimatedRadioGroup,
  NavDropdownContent,
  NavDropdownItem,
  NavDropdownPortal,
  NavDropdownRadioItem,
  NavDropdownSeparator,
  NavDropdownSub,
  NavDropdownSubContent,
  NavDropdownSubTrigger,
  NavDropdownTrigger,
} from "@/components/bottom-nav/base/nav-dropdown";
import {
  BarButton,
  handleCanvasMenuClose,
} from "@/components/canvas/bar-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/hooks/use-theme";
import { getBookmarks } from "@/lib/bookmarks/storage";
import {
  BOARD_BACKGROUNDS,
  createBoard,
  duplicateBoard,
  updateBoard,
} from "@/lib/canvas/boards";
import { deleteBoardWithUndo } from "@/lib/canvas/board-undo";
import { getMediaItems } from "@/lib/media/storage";
import { cn } from "@/lib/utils";
import {
  $canvasBoardId,
  $canvasBoards,
  $canvasController,
  openCanvasBoard,
  requestCanvasFill,
  setCanvasBoards,
} from "@/stores/canvas";
import type { CanvasBoard } from "@/types/canvas";

/** Submenus end level with their menu, clear of the nav under it. */
const ABOVE_NAV = { top: 24, right: 24, bottom: 79, left: 24 };

/** 4px, with no track. Firefox can't size one, so it gets its own thin one. */
const THIN_SCROLLBAR =
  "[&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D1CFC0]/25 [&::-webkit-scrollbar-track]:bg-transparent supports-[-moz-appearance:none]:[scrollbar-width:thin]";

type TagGroup = { tag: string; siteIds: string[]; mediaIds: string[] };

const getTagGroups = async (): Promise<TagGroup[]> => {
  const [bookmarks, media] = await Promise.all([
    getBookmarks(),
    getMediaItems(),
  ]);
  const groups = new Map<string, TagGroup>();
  const groupOf = (tag: string) => {
    const group = groups.get(tag) ?? { tag, siteIds: [], mediaIds: [] };
    groups.set(tag, group);
    return group;
  };
  for (const { id, tags } of bookmarks)
    for (const tag of tags) groupOf(tag).siteIds.push(id);
  for (const { id, tags } of media)
    for (const tag of tags) groupOf(tag).mediaIds.push(id);
  return [...groups.values()].sort((a, b) => a.tag.localeCompare(b.tag));
};

const reportFailure = (cause: unknown) => {
  console.error("Could not change the boards.", cause);
  toast.error("Could not change the boards.");
};

/** Shown at once; the storage change that follows confirms it. */
const addAndOpen = (board: CanvasBoard) => {
  setCanvasBoards([...$canvasBoards.get(), board]);
  openCanvasBoard(board.id);
};

const nextBoardName = (boards: readonly CanvasBoard[]) => {
  const names = new Set(boards.map(({ name }) => name));
  let number = boards.length + 1;
  while (names.has(`Canvas ${number}`)) number += 1;
  return `Canvas ${number}`;
};

/** Switches, makes, renames, colors, copies and deletes boards. */
export const CanvasBoardMenu = () => {
  const boards = useStore($canvasBoards);
  const boardId = useStore($canvasBoardId);
  const board = boards.find(({ id }) => id === boardId);
  const [tagGroups, setTagGroups] = useState<TagGroup[]>([]);
  const [renaming, setRenaming] = useState<CanvasBoard | null>(null);

  const handleOpenChange = (open: boolean) => {
    if (open) void getTagGroups().then(setTagGroups).catch(reportFailure);
  };

  const handleNew = () => {
    void createBoard(nextBoardName(boards))
      .then(addAndOpen)
      .catch(reportFailure);
  };

  const handleFromTag = ({ tag, siteIds, mediaIds }: TagGroup) => {
    void createBoard(tag)
      .then((created) => {
        requestCanvasFill({ boardId: created.id, siteIds, mediaIds });
        addAndOpen(created);
      })
      .catch(reportFailure);
  };

  const handleDuplicate = () => {
    if (!board) return;
    // Copies what is stored, so what was just drawn is stored first.
    void Promise.resolve($canvasController.get()?.flush())
      .then(() => duplicateBoard(board))
      .then(addAndOpen)
      .catch(reportFailure);
  };

  const handleDelete = () => {
    if (!board) return;
    void Promise.resolve($canvasController.get()?.flush())
      .then(() => deleteBoardWithUndo(board))
      .catch(reportFailure);
  };

  return (
    <>
      <NavDropdown onOpenChange={handleOpenChange}>
        <NavDropdownTrigger asChild>
          <BarButton label="Boards" className="max-w-36">
            <SquareDashed />
            <span className="truncate max-md:sr-only">
              {board?.name ?? "Canvas"}
            </span>
          </BarButton>
        </NavDropdownTrigger>
        <NavDropdownContent
          side="top"
          align="start"
          sideOffset={15}
          onCloseAutoFocus={handleCanvasMenuClose}
          className="w-60"
        >
          <div className={cn("max-h-[40svh] overflow-y-auto", THIN_SCROLLBAR)}>
            <NavDropdownAnimatedRadioGroup
              value={boardId}
              onValueChange={openCanvasBoard}
            >
              {boards.map(({ id, name }) => (
                <NavDropdownRadioItem key={id} value={id} className="mb-1">
                  <span className="truncate">{name}</span>
                </NavDropdownRadioItem>
              ))}
            </NavDropdownAnimatedRadioGroup>
          </div>
          <NavDropdownSeparator />
          <NavDropdownItem onSelect={handleNew}>
            <FilePlus2 />
            New board
          </NavDropdownItem>
          {tagGroups.length > 0 && (
            <NavDropdownSub>
              <NavDropdownSubTrigger>
                <Tags />
                New board from tag
              </NavDropdownSubTrigger>
              <NavDropdownPortal>
                <NavDropdownSubContent collisionPadding={ABOVE_NAV}>
                  {/* Scrolls inside the padding, so the edges always keep their spacing. */}
                  <div
                    className={cn(
                      "max-h-[min(50svh,calc(var(--radix-dropdown-menu-content-available-height)-1.5rem))] overflow-y-auto",
                      THIN_SCROLLBAR,
                    )}
                  >
                    {tagGroups.map((group) => (
                      <NavDropdownItem
                        key={group.tag}
                        onSelect={() => handleFromTag(group)}
                      >
                        <span className="max-w-48 truncate">{group.tag}</span>
                        <span className="ml-auto pl-4 text-xs opacity-55">
                          {group.siteIds.length + group.mediaIds.length}
                        </span>
                      </NavDropdownItem>
                    ))}
                  </div>
                </NavDropdownSubContent>
              </NavDropdownPortal>
            </NavDropdownSub>
          )}
          <NavDropdownSeparator />
          <NavDropdownItem
            disabled={!board}
            onSelect={() => setRenaming(board ?? null)}
          >
            <PencilLine />
            Rename
          </NavDropdownItem>
          {board && <BackgroundMenu board={board} />}
          <NavDropdownItem disabled={!board} onSelect={handleDuplicate}>
            <Copy />
            Duplicate
          </NavDropdownItem>
          <NavDropdownItem disabled={!board} onSelect={handleDelete}>
            <Trash2 />
            Delete
          </NavDropdownItem>
        </NavDropdownContent>
      </NavDropdown>
      <RenameDialog
        key={renaming?.id}
        board={renaming}
        onClose={() => setRenaming(null)}
      />
    </>
  );
};

const BackgroundMenu = ({ board }: { board: CanvasBoard }) => {
  const { dark } = useTheme();

  const handleChange = (background: string) => {
    setCanvasBoards(
      $canvasBoards
        .get()
        .map((entry) =>
          entry.id === board.id ? { ...entry, background } : entry,
        ),
    );
    void updateBoard(board.id, { background }).catch(reportFailure);
  };

  return (
    <NavDropdownSub>
      <NavDropdownSubTrigger>
        <Palette />
        Background
      </NavDropdownSubTrigger>
      <NavDropdownPortal>
        <NavDropdownSubContent>
          <div className="grid grid-cols-3 gap-1">
            {BOARD_BACKGROUNDS.map((color) => (
              <NavDropdownItem
                key={color}
                aria-label={`Background ${color}`}
                onSelect={(event) => {
                  event.preventDefault();
                  handleChange(color);
                }}
                className="size-9 justify-center p-0"
              >
                <span
                  className={cn(
                    "size-6 rounded-full border border-white/25",
                    dark && "hue-rotate-180 invert-[0.93]",
                    board.background === color &&
                      "outline-2 outline-offset-1 outline-[#F76F53]",
                  )}
                  style={{ backgroundColor: color }}
                />
              </NavDropdownItem>
            ))}
          </div>
          <label className="mt-1 flex h-8 cursor-pointer items-center gap-2 rounded-[7px] px-2 text-sm hover:bg-[#D1CFC0]/12">
            <input
              type="color"
              value={board.background}
              onChange={(event) => handleChange(event.target.value)}
              className="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            Custom color
          </label>
        </NavDropdownSubContent>
      </NavDropdownPortal>
    </NavDropdownSub>
  );
};

type RenameDialogProps = { board: CanvasBoard | null; onClose: () => void };

const RenameDialog = ({ board, onClose }: RenameDialogProps) => {
  const [name, setName] = useState(board?.name ?? "");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!board || !trimmed) return;
    setCanvasBoards(
      $canvasBoards
        .get()
        .map((entry) =>
          entry.id === board.id ? { ...entry, name: trimmed } : entry,
        ),
    );
    void updateBoard(board.id, { name: trimmed }).catch(reportFailure);
    onClose();
  };

  return (
    <Dialog open={board !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-sm"
        onCloseAutoFocus={handleCanvasMenuClose}
      >
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Rename board</DialogTitle>
            <DialogDescription>
              Only the name changes. What is on it stays.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            aria-label="Board name"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              Rename
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
