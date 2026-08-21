import { useStore } from "@nanostores/react";
import { cn } from "@/lib/utils";
import { $boardLayout } from "@/stores/board";
import type { Bookmark } from "@/types";
import { BoardCard } from "./card";
import "@/styles/iframe-styles.css";

type BoardGridProps = {
	bookmarks: Bookmark[];
	onEdit: (bookmark: Bookmark) => void;
};

export const BoardGrid = ({ bookmarks, onEdit }: BoardGridProps) => {
	const layout = useStore($boardLayout);

	return (
		<div className={cn("bookmarks-container gap-5", layout)}>
			{bookmarks.map((bookmark) => (
				<BoardCard key={bookmark.id} bookmark={bookmark} onEdit={onEdit} />
			))}
		</div>
	);
};
