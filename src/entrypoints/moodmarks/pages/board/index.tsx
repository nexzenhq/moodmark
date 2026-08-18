import { useStore } from "@nanostores/react";
import { $boardFavouriteOnly, $boardQuery } from "@/stores/board";
import { matchesBoardFilters } from "./filters";
import { DUMMY_MARKS } from "./fixtures";
import { BoardGrid } from "./grid";

export const BoardPage = () => {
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
