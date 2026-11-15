import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useStore } from "@nanostores/react";
import { BoardActions } from "@/components/bottom-nav/actions/board-actions";
import { EditBookmarkDrawer } from "@/components/moodmarks/edit-bookmark";
import { EmptyBoard } from "@/components/moodmarks/empty-board";
import { BoardGrid } from "@/components/moodmarks/grid";
import {
	keepKnownTagFilters,
	matchesBoardFilters,
} from "@/components/moodmarks/filters";
import { getBookmarks, getTags } from "@/lib/bookmarks/storage";
import { getDefaultFavouriteOnly, getDefaultOpenTags } from "@/lib/preferences";
import {
	$boardFavouriteOnly,
	$boardQuery,
	$boardSelectedTags,
	pruneBoardSelectedIds,
	pruneBoardSelectedTags,
	setBoardFavouriteOnly,
	setBoardSelectedTags,
	setBoardVisibleIds,
} from "@/stores/board";
import { $page } from "@/stores/page";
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
	const selectedTags = useStore($boardSelectedTags);
	const favouriteOnly = useStore($boardFavouriteOnly);
	const activePage = useStore($page);
	const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
	const [tags, setTags] = useState<string[]>([]);
	const [editing, setEditing] = useState<Bookmark | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const visibleIds = useMemo(
		() =>
			bookmarks
				.filter((bookmark) =>
					matchesBoardFilters(bookmark, query, selectedTags, favouriteOnly),
				)
				.map((bookmark) => bookmark.id),
		[bookmarks, query, selectedTags, favouriteOnly],
	);
	const matchCount = visibleIds.length;

	useEffect(() => {
		setBoardVisibleIds(visibleIds);
	}, [visibleIds]);

	useEffect(() => {
		pruneBoardSelectedIds(bookmarks.map((bookmark) => bookmark.id));
	}, [bookmarks]);

	useEffect(() => {
		if (activePage !== "board") setEditing(null);
	}, [activePage]);

	useEffect(() => {
		if (!editing) return;
		if (!bookmarks.some((bookmark) => bookmark.id === editing.id)) {
			setEditing(null);
		}
	}, [bookmarks, editing]);

	useLayoutEffect(() => {
		if (activePage !== "board" || isLoading || bookmarks.length === 0) return;

		const viewport = document.querySelector<HTMLElement>(
			"[data-slot='scroll-area-viewport']",
		);
		if (!viewport) return;

		const y = viewport.scrollTop;

		const pin = () => {
			viewport.scrollTop = y;
		};
		const unlock = () => {
			viewport.removeEventListener("scroll", pin);
			document.removeEventListener("wheel", unlock);
			document.removeEventListener("pointerdown", unlock);
			document.removeEventListener("keydown", unlock);
		};

		viewport.addEventListener("scroll", pin);
		document.addEventListener("wheel", unlock, { passive: true });
		document.addEventListener("pointerdown", unlock);
		document.addEventListener("keydown", unlock);

		return unlock;
	}, [activePage, isLoading, bookmarks.length]);

	useEffect(() => {
		const refresh = async () => {
			const [nextBookmarks, nextTags, defaultTags, defaultFavouriteOnly] =
				await Promise.all([
					getBookmarks(),
					getTags(),
					getDefaultOpenTags(),
					getDefaultFavouriteOnly(),
				]);
			setBookmarks(nextBookmarks);
			setTags(nextTags);
			setBoardSelectedTags(keepKnownTagFilters(defaultTags, nextTags));
			setBoardFavouriteOnly(defaultFavouriteOnly);
			pruneBoardSelectedTags(nextTags);
			setIsLoading(false);
		};

		void refresh();

		const handleStorageChange = (
			changes: { [key: string]: Browser.storage.StorageChange },
			area: string,
		) => {
			if (area !== "local") return;
			if (changes.moodmark_bookmarks || changes.moodmark_tags) {
				void Promise.all([getBookmarks(), getTags()]).then(
					([nextBookmarks, nextTags]) => {
						setBookmarks(nextBookmarks);
						setTags(nextTags);
						pruneBoardSelectedTags(nextTags);
					},
				);
			}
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
			<BoardGrid bookmarks={bookmarks} onEdit={setEditing} />
			<EditBookmarkDrawer
				bookmark={editing}
				allTags={tags}
				onClose={() => setEditing(null)}
			/>
		</main>
	);
};

export default BoardPage;
