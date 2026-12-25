import { restoreBookmarks } from "@/lib/bookmarks/storage";
import { offerUndo } from "@/lib/undo";
import { $selectMenuOpen } from "@/stores/nav";
import { setBoardSelectedIds } from "@/stores/board";
import type { Bookmark } from "@/types";

export const offerDeleteUndo = (options: {
  bookmarks: Bookmark[];
  previousOrder: string[];
  selectedIds?: string[];
  message: string;
}) => {
  const { bookmarks, previousOrder, message } = options;
  if (bookmarks.length === 0) return;
  const selectedIds = options.selectedIds ?? bookmarks.map((b) => b.id);

  offerUndo({
    message,
    undoneMessage:
      bookmarks.length === 1
        ? "Moodmark restored."
        : `Restored ${bookmarks.length} moodmarks.`,
    undo: async () => {
      await restoreBookmarks(bookmarks, previousOrder);
      if ($selectMenuOpen.get()) setBoardSelectedIds(selectedIds);
    },
  });
};
