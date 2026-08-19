import { useEffect, useMemo, useState } from "react";
import { useStore } from "@nanostores/react";
import { BoardActions } from "@/components/bottom-nav/actions/board-actions";
import { EmptyBoard } from "@/components/moodmarks/empty-board";
import { BoardGrid } from "@/components/moodmarks/grid";
import { matchesBoardFilters } from "@/components/moodmarks/filters";
import { getBookmarks } from "@/lib/bookmarks/storage";
import { $boardQuery } from "@/stores/board";
import type { Bookmark } from "@/types";
import type { MoodmarkPageMetadata } from "@/types/page-types";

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
	const query = useStore($boardQuery);
	const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	const matchCount = useMemo(
		() =>
			bookmarks.filter((bookmark) => matchesBoardFilters(bookmark, query))
				.length,
		[bookmarks, query],
	);

	useEffect(() => {
		const refresh = async () => {
			setBookmarks(await getBookmarks());
			setIsLoading(false);
		};

		void refresh();

		const handleStorageChange = (
			changes: { [key: string]: Browser.storage.StorageChange },
			area: string,
		) => {
			if (area !== "local") return;
			if (changes.moodmark_bookmarks) void refresh();
		};

		browser.storage.onChanged.addListener(handleStorageChange);
		return () => browser.storage.onChanged.removeListener(handleStorageChange);
	}, []);

	if (isLoading) return null;
	if (bookmarks.length === 0) return <EmptyBoard onImported={setBookmarks} />;

	return (
		<main className="">
			{matchCount === 0 && (
				<p className="pb-6 text-center font-instrument text-xl text-muted-foreground italic">
					No moodmarks match.
				</p>
			)}
			<BoardGrid bookmarks={bookmarks} />
		</main>
	);
};

export default BoardPage;
