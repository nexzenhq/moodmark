import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { MediaActions } from "@/components/bottom-nav/actions/media-actions";
import { EditMediaDrawer } from "@/components/media/edit-media";
import { EmptyMedia } from "@/components/media/empty-media";
import {
  HiddenKindsState,
  MissingKindState,
  NoMatchesState,
} from "@/components/media/media-empty-states";
import { matchesMediaFilters } from "@/components/media/filters";
import { MediaCard } from "@/components/media/media-card";
import { MediaDropOverlay } from "@/components/media/media-drop-overlay";
import { MediaLightbox } from "@/components/media/media-lightbox";
import { MediaMasonry } from "@/components/media/media-masonry";
import { useMediaPasteDrop } from "@/hooks/use-media-paste-drop";
import { useStorageChange } from "@/hooks/use-storage-change";
import { pruneMediaBlobs } from "@/lib/media/blobs";
import { getMediaItems, MEDIA_KEY } from "@/lib/media/storage";
import { getTags } from "@/lib/bookmarks/storage";
import {
  $mediaColumns,
  $mediaDisplay,
  $mediaFavouriteOnly,
  $mediaQuery,
  $mediaSelectedIds,
  $mediaSelectedTags,
  pruneMediaSelectedIds,
  pruneMediaSelectedTags,
  clearMediaFilters,
  setMediaDisplay,
  setMediaQuery,
  setMediaVisibleIds,
  type MediaDisplay,
} from "@/stores/media";
import { $selectMenuOpen } from "@/stores/nav";
import type { MediaItem } from "@/types";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
  id: "media",
  label: "Images & Videos",
  icon: "images",
  order: 15,
} satisfies MoodmarkPageMetadata;

export const PageActions = MediaActions;

const MEDIA_STORAGE_KEYS = [MEDIA_KEY];
const TAG_STORAGE_KEYS = ["moodmark_tags"];

const MediaPage = () => {
  const query = useStore($mediaQuery);
  const selectedTags = useStore($mediaSelectedTags);
  const favouriteOnly = useStore($mediaFavouriteOnly);
  const columns = useStore($mediaColumns);
  const display = useStore($mediaDisplay);
  const selectOpen = useStore($selectMenuOpen);
  const selectedIds = useStore($mediaSelectedIds);
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  // The open drawer follows storage changes, and closes if the item goes.
  const editing = items.find((item) => item.id === editingId) ?? null;
  const latestReadRef = useRef(0);
  const dragging = useMediaPasteDrop();

  const visibleItems = useMemo(
    () =>
      items.filter(
        (item) =>
          (item.kind === "video" ? display.videos : display.images) &&
          matchesMediaFilters(item, query, selectedTags, favouriteOnly),
      ),
    [items, query, selectedTags, favouriteOnly, display.images, display.videos],
  );

  // Select All in the nav selects what the board shows.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- publishes the visible ids to the nav's store
  useEffect(() => {
    setMediaVisibleIds(visibleItems.map((item) => item.id));
  }, [visibleItems]);

  // Storage reads can resolve out of order; only the newest one may apply.
  const refresh = useCallback(() => {
    const read = ++latestReadRef.current;
    return getMediaItems().then((next) => {
      if (read !== latestReadRef.current) return next;
      setItems(next);
      setIsLoading(false);
      pruneMediaSelectedIds(next.map((item) => item.id));
      return next;
    });
  }, []);

  // Tags feed the edit drawer; a renamed or deleted tag must not stay
  // selected as a filter.
  const refreshTags = useCallback(() => {
    void getTags().then((next) => {
      setTags(next);
      pruneMediaSelectedTags(next);
    });
  }, []);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads tags from storage on mount
  useEffect(refreshTags, [refreshTags]);
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads media from storage and prunes orphaned bytes
  useEffect(() => {
    void refresh().then((loaded) =>
      // Bytes of items deleted with no undo, or never saved.
      pruneMediaBlobs(loaded.map((item) => item.id)).catch((cause) =>
        console.error("Could not tidy stored media.", cause),
      ),
    );
  }, [refresh]);
  useStorageChange(MEDIA_STORAGE_KEYS, () => void refresh());
  useStorageChange(TAG_STORAGE_KEYS, refreshTags);

  const handleEdit = useCallback(
    (item: MediaItem) => setEditingId(item.id),
    [],
  );

  if (isLoading) return null;
  if (items.length === 0)
    return (
      <>
        <EmptyMedia />
        <MediaDropOverlay visible={dragging} />
      </>
    );

  return (
    <main>
      <MediaDropOverlay visible={dragging} />
      {visibleItems.length === 0 && (
        <BoardEmptyState
          items={items}
          display={display}
          query={query}
          filtered={selectedTags.length > 0 || favouriteOnly}
        />
      )}
      <MediaMasonry
        items={visibleItems}
        columns={columns}
        renderItem={(item) => (
          <MediaCard
            key={item.id}
            item={item}
            selectOpen={selectOpen}
            selected={selectedIdSet.has(item.id)}
            onOpen={setOpenId}
            onEdit={handleEdit}
            display={display}
          />
        )}
      />
      <EditMediaDrawer
        item={editing}
        allTags={tags}
        onClose={() => setEditingId(null)}
      />
      <MediaLightbox
        items={visibleItems}
        openId={openId}
        onOpenChange={setOpenId}
      />
    </main>
  );
};

type BoardEmptyStateProps = {
  items: MediaItem[];
  display: MediaDisplay;
  query: string;
  filtered: boolean;
};

/** Why a board with saved media shows nothing, and how to get it back. */
const BoardEmptyState = ({
  items,
  display,
  query,
  filtered,
}: BoardEmptyStateProps) => {
  if (!display.images && !display.videos)
    return (
      <HiddenKindsState
        onShowImages={() => setMediaDisplay("images", true)}
        onShowVideos={() => setMediaDisplay("videos", true)}
      />
    );

  const shownKind = display.images ? "image" : "video";
  const hasShownKind =
    (display.images && items.some((item) => item.kind === "image")) ||
    (display.videos && items.some((item) => item.kind === "video"));
  if (!hasShownKind)
    return (
      <MissingKindState
        kind={shownKind}
        onShowOther={() =>
          setMediaDisplay(shownKind === "image" ? "videos" : "images", true)
        }
      />
    );

  return (
    <NoMatchesState
      query={query}
      filtered={filtered}
      onClearSearch={() => setMediaQuery("")}
      onClearFilters={clearMediaFilters}
    />
  );
};

export default MediaPage;
