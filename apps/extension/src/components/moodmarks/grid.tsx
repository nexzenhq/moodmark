import { useMemo } from "react";
import { useStore } from "@nanostores/react";
import { cn } from "@/lib/utils";
import {
  $boardDisplay,
  $boardLayout,
  $boardLive,
  $boardSelectedIds,
} from "@/stores/board";
import { $selectMenuOpen } from "@/stores/nav";
import type { Bookmark } from "@/types";
import type { PanelTab } from "./edit-bookmark";
import { BoardCard } from "./card";
import "@/styles/iframe-styles.css";

type BoardGridProps = {
  bookmarks: Bookmark[];
  visibleIds: ReadonlySet<string>;
  onEdit: (bookmark: Bookmark, tab?: PanelTab) => void;
};

export const BoardGrid = ({
  bookmarks,
  visibleIds,
  onEdit,
}: BoardGridProps) => {
  const layout = useStore($boardLayout);
  const live = useStore($boardLive);
  const display = useStore($boardDisplay);
  const selectOpen = useStore($selectMenuOpen);
  const selectedIds = useStore($boardSelectedIds);
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <div className={cn("bookmarks-container gap-5", layout)}>
      {bookmarks.map((bookmark) => (
        <BoardCard
          key={bookmark.id}
          bookmark={bookmark}
          visible={visibleIds.has(bookmark.id)}
          selected={selectedIdSet.has(bookmark.id)}
          selectOpen={selectOpen}
          layout={layout}
          live={live}
          display={display}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
};
