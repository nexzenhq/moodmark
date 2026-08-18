import type { ReactNode } from "react";
import { memo } from "react";
import { useStore } from "@nanostores/react";
import { cn } from "@/lib/utils";
import { $boardFavouriteOnly, $boardQuery, $boardView } from "@/stores/board";
import { BoardCardPreview } from "./card";
import { matchesBoardFilters } from "./filters";
import { DUMMY_MARKS, DUMMY_MARKS_BY_ID } from "./fixtures";

const VIEW_CLASS = {
	grid: "grid grid-cols-2 gap-3 md:grid-cols-3",
	list: "flex flex-col gap-2",
} as const;

export const BoardGrid = () => {
	const view = useStore($boardView);

	return (
		<div className={VIEW_CLASS[view]}>
			{DUMMY_MARKS.map((mark) => (
				<BoardCard key={mark.id} id={mark.id} />
			))}
		</div>
	);
};

const BoardCard = memo(function BoardCard({ id }: { id: string }) {
	const mark = DUMMY_MARKS_BY_ID[id];
	if (!mark) return null;

	return (
		<BoardCardShell id={id}>
			<BoardCardPreview mark={mark} />
		</BoardCardShell>
	);
});

const BoardCardShell = ({
	id,
	children,
}: {
	id: string;
	children: ReactNode;
}) => {
	const query = useStore($boardQuery);
	const favouriteOnly = useStore($boardFavouriteOnly);
	const view = useStore($boardView);
	const mark = DUMMY_MARKS_BY_ID[id];
	if (!mark) return null;

	const visible = matchesBoardFilters(mark, query, favouriteOnly);

	return (
		<article
			hidden={!visible}
			className={cn(
				"overflow-hidden rounded-2xl border border-border bg-card/40",
				view === "list" && "md:max-w-xl",
				!visible && "hidden",
			)}
		>
			{children}
		</article>
	);
};
