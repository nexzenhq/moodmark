import { LayoutGrid, List, Star } from "lucide-react";
import { useStore } from "@nanostores/react";
import {
	$boardFavouriteOnly,
	$boardQuery,
	$boardView,
	setBoardQuery,
	setBoardView,
	toggleBoardFavouriteOnly,
	type BoardView,
} from "@/stores/board";
import { NavButton } from "../base/nav-button";
import { NavRadioGroup, NavRadioGroupItem } from "../base/nav-radio-group";
import { NavSearch } from "../base/nav-search";

export function BoardActions() {
	const query = useStore($boardQuery);
	const view = useStore($boardView);
	const favouriteOnly = useStore($boardFavouriteOnly);

	return (
		<>
			<NavRadioGroup
				value={view}
				onValueChange={(value) => setBoardView(value as BoardView)}
			>
				<NavRadioGroupItem value="grid" aria-label="Grid view">
					<LayoutGrid />
				</NavRadioGroupItem>
				<NavRadioGroupItem value="list" aria-label="List view">
					<List />
				</NavRadioGroupItem>
			</NavRadioGroup>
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
