import { useStore } from "@nanostores/react";
import { BoardGrid } from "@/components/moodmarks/grid";
import { matchesBoardFilters } from "@/components/moodmarks/filters";
import { DUMMY_MARKS } from "@/components/moodmarks/fixtures";
import { $boardFavouriteOnly, $boardQuery } from "@/stores/board";
import { BoardActions } from "@/components/bottom-nav/actions/board-actions";
import type { MoodmarkPageMetadata } from "@/types/page-types";
import "@/styles/iframe-styles.css";

export const page = {
	id: "board",
	label: "Moodmarks",
	icon: "layout-grid",
	order: 10,
	default: true,
	keepMounted: true,
} satisfies MoodmarkPageMetadata;

// Lets the auto-discovered registry load this page's nav controls
// without maintaining a separate page-to-actions map.
export const PageActions = BoardActions;
const BoardPage = () => {
	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
			<div>
				<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Board
				</p>
				<h1 className="font-instrument text-4xl italic">Moodmarks</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Search and filters live in the nav. Cards stay mounted.
				</p>
			</div>
			<BoardStatus />
			<BoardGrid />
		</div>
	);
};

const BoardStatus = () => {
	const query = useStore($boardQuery);
	const favouriteOnly = useStore($boardFavouriteOnly);
	const matchCount = DUMMY_MARKS.filter((mark) =>
		matchesBoardFilters(mark, query, favouriteOnly),
	).length;

	if (matchCount > 0) return null;

	return (
		<p className="font-instrument text-xl text-muted-foreground italic">
			No moodmarks match.
		</p>
	);
};

export default BoardPage;
