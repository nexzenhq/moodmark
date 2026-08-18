import { LayoutGrid, List, Star } from "lucide-react";
import { useStore } from "@nanostores/react";
import {
	$boardFavouriteOnly,
	$boardQuery,
	$boardView,
	setBoardQuery,
	setBoardView,
	toggleBoardFavouriteOnly,
} from "@/stores/board";
import { NavButton } from "../nav-button";
import { NavSearch } from "../nav-search";

export function BoardActions() {
	const query = useStore($boardQuery);
	const view = useStore($boardView);
	const favouriteOnly = useStore($boardFavouriteOnly);

	return (
		<>
			<NavButton
				active={view === "grid"}
				aria-label="Grid view"
				onClick={() => setBoardView("grid")}
			>
				<LayoutGrid />
			</NavButton>
			<NavButton
				active={view === "list"}
				aria-label="List view"
				onClick={() => setBoardView("list")}
			>
				<List />
			</NavButton>
			<NavSearch
				value={query}
				onChange={setBoardQuery}
				placeholder="Search moodmarks..."
				className="w-52 flex-none"
			/>
			<NavButton
				active={favouriteOnly}
				aria-label="Favourites only"
				onClick={toggleBoardFavouriteOnly}
			>
				<Star />
			</NavButton>
		</>
	);
}
