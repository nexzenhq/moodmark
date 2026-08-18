import { LayoutGrid, List, MousePointer2, Star } from "lucide-react";
import { useStore } from "@nanostores/react";
import {
	$boardQuery,
	$boardView,
	$selectionMode,
	setBoardQuery,
	setBoardView,
	setSelectionMode,
	type BoardView,
} from "@/stores/board";
import { NavButton } from "../base/nav-button";
import { NavRadioGroup, NavRadioGroupItem } from "../base/nav-radio-group";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";

export function BoardActions() {
	const selectionMode = useStore($selectionMode);
	const query = useStore($boardQuery);
	const view = useStore($boardView);

	return (
		<>
			<NavButton
				active={selectionMode}
				aria-label="Selection mode"
				onClick={() => setSelectionMode(!selectionMode)}
			>
				<MousePointer2 fill={selectionMode ? "currentColor" : "none"} />
			</NavButton>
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
			/>
		</>
	);
}
