import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { useStore } from "@nanostores/react";
import { BoardActions } from "@/components/bottom-nav/actions/board-actions";
import {
  DEFAULT_PANEL_TAB,
  EditBookmarkDrawer,
  type PanelTab,
} from "@/components/moodmarks/edit-bookmark";
import { EmptyBoard } from "@/components/moodmarks/empty-board";
import { BoardGrid } from "@/components/moodmarks/grid";
import {
  keepKnownTagFilters,
  matchesBoardFilters,
} from "@/components/moodmarks/filters";
import { reuseUnchangedBookmarks } from "@/lib/bookmarks/reuse";
import { getBookmarks, getTags } from "@/lib/bookmarks/storage";
import { loadSiteShots, pruneSiteShots } from "@/lib/bookmarks/site-shots";
import { getCanvasSiteUrls } from "@/lib/canvas/boards";
import {
  BOARD_LIVE_KEY,
  DEFAULT_BOARD_LIVE,
  getBoardLive,
  getDefaultFavouriteOnly,
  getDefaultOpenTags,
} from "@/lib/preferences";
import {
  $boardFavouriteOnly,
  $boardLive,
  $boardQuery,
  $boardSelectedTags,
  pruneBoardSelectedIds,
  pruneBoardSelectedTags,
  setBoardFavouriteOnly,
  setBoardSelectedTags,
  setBoardVisibleIds,
  syncBoardLive,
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

/** Screenshots of sites on a canvas stay, even once their moodmark is gone. */
const pruneUnusedShots = async (bookmarks: readonly Bookmark[]) => {
  try {
    const canvasUrls = await getCanvasSiteUrls();
    await pruneSiteShots([...bookmarks.map(({ url }) => url), ...canvasUrls]);
  } catch (cause) {
    console.error("Could not tidy site screenshots.", cause);
  }
};

const BoardPage = () => {
  const query = useStore($boardQuery);
  const selectedTags = useStore($boardSelectedTags);
  const favouriteOnly = useStore($boardFavouriteOnly);
  const activePage = useStore($page);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [editing, setEditing] = useState<Bookmark | null>(null);
  const [editingTab, setEditingTab] = useState<PanelTab>(DEFAULT_PANEL_TAB);
  // Stable, so the memoized cards don't re-render.
  const handleEdit = useCallback((bookmark: Bookmark, tab?: PanelTab) => {
    setEditingTab(tab ?? DEFAULT_PANEL_TAB);
    setEditing(bookmark);
  }, []);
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
  const visibleIdSet = useMemo(() => new Set(visibleIds), [visibleIds]);
  const matchCount = visibleIds.length;

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- publishes the visible ids to the nav's store
  useEffect(() => {
    setBoardVisibleIds(visibleIds);
  }, [visibleIds]);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- drops selected ids whose bookmarks are gone from the nav's store
  useEffect(() => {
    pruneBoardSelectedIds(bookmarks.map((bookmark) => bookmark.id));
  }, [bookmarks]);

  // Leaving the board or deleting the bookmark closes its editor.
  if (
    editing &&
    (activePage !== "board" ||
      !bookmarks.some((bookmark) => bookmark.id === editing.id))
  ) {
    setEditing(null);
  }

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- holds the viewport's scroll position in the DOM until the user scrolls, clicks or types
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

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads bookmarks and saved defaults from storage and follows their changes
  useEffect(() => {
    // Storage reads can resolve out of order; only the newest one may apply.
    let latestRead = 0;
    let cancelled = false;

    // The nav filters work while the board is still loading. A choice made
    // then is newer than the saved defaults, so the defaults must not undo it.
    let filtersTouched = false;
    const markTouched = () => {
      filtersTouched = true;
    };
    // Same for the live toggle and its saved value.
    let liveTouched = false;
    const stopWatchingFilters = [
      $boardSelectedTags.listen(markTouched),
      $boardFavouriteOnly.listen(markTouched),
      $boardLive.listen(() => {
        liveTouched = true;
      }),
    ];
    const stopFilterWatch = () => {
      for (const stop of stopWatchingFilters) stop();
    };

    const refresh = async () => {
      const [defaultTags, defaultFavouriteOnly, live] = await Promise.all([
        getDefaultOpenTags(),
        getDefaultFavouriteOnly(),
        getBoardLive(),
        // Before the first render, so preview mode never flashes empty cards.
        loadSiteShots(),
      ]);
      // Re-read until no storage change arrived meanwhile, so the default
      // filters are checked against the current tags, not a stale snapshot.
      let read: number;
      let nextBookmarks: Bookmark[];
      let nextTags: string[];
      do {
        read = ++latestRead;
        [nextBookmarks, nextTags] = await Promise.all([
          getBookmarks(),
          getTags(),
        ]);
        if (cancelled) return;
      } while (read !== latestRead);

      stopFilterWatch();
      if (!liveTouched) syncBoardLive(live);
      setBookmarks(nextBookmarks);
      void pruneUnusedShots(nextBookmarks);
      setTags(nextTags);
      if (!filtersTouched) {
        setBoardSelectedTags(keepKnownTagFilters(defaultTags, nextTags));
        setBoardFavouriteOnly(defaultFavouriteOnly);
      }
      pruneBoardSelectedTags(nextTags);
      setIsLoading(false);
    };

    void refresh();

    const handleStorageChange = (
      changes: { [key: string]: Browser.storage.StorageChange },
      area: string,
    ) => {
      if (area !== "local") return;
      const liveChange = changes[BOARD_LIVE_KEY];
      if (liveChange) {
        syncBoardLive(
          (liveChange.newValue as boolean | undefined) ?? DEFAULT_BOARD_LIVE,
        );
      }
      if (!changes.moodmark_bookmarks && !changes.moodmark_tags) return;

      const read = ++latestRead;
      void Promise.all([getBookmarks(), getTags()]).then(
        ([nextBookmarks, nextTags]) => {
          if (cancelled || read !== latestRead) return;
          setBookmarks((current) =>
            reuseUnchangedBookmarks(current, nextBookmarks),
          );
          void pruneUnusedShots(nextBookmarks);
          setTags(nextTags);
          pruneBoardSelectedTags(nextTags);
        },
      );
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => {
      cancelled = true;
      stopFilterWatch();
      browser.storage.onChanged.removeListener(handleStorageChange);
    };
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
      <BoardGrid
        bookmarks={bookmarks}
        visibleIds={visibleIdSet}
        onEdit={handleEdit}
      />
      <EditBookmarkDrawer
        bookmark={editing}
        tab={editingTab}
        allTags={tags}
        onClose={() => setEditing(null)}
      />
    </main>
  );
};

export default BoardPage;
