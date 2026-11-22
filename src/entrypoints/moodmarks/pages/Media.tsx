import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { MediaActions } from "@/components/bottom-nav/actions/media-actions";
import { EmptyMedia } from "@/components/media/empty-media";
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
	$mediaFavouriteOnly,
	$mediaQuery,
	$mediaSelectedTags,
	pruneMediaSelectedTags,
} from "@/stores/media";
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

const pruneTagFilters = () => {
	void getTags().then(pruneMediaSelectedTags);
};

const MediaPage = () => {
	const query = useStore($mediaQuery);
	const selectedTags = useStore($mediaSelectedTags);
	const favouriteOnly = useStore($mediaFavouriteOnly);
	const [items, setItems] = useState<MediaItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [openId, setOpenId] = useState<string | null>(null);
	const latestReadRef = useRef(0);
	const dragging = useMediaPasteDrop();

	const visibleItems = useMemo(
		() =>
			items.filter((item) =>
				matchesMediaFilters(item, query, selectedTags, favouriteOnly),
			),
		[items, query, selectedTags, favouriteOnly],
	);

	// Storage reads can resolve out of order; only the newest one may apply.
	const refresh = useCallback(() => {
		const read = ++latestReadRef.current;
		return getMediaItems().then((next) => {
			if (read !== latestReadRef.current) return next;
			setItems(next);
			setIsLoading(false);
			return next;
		});
	}, []);

	useEffect(() => {
		void refresh().then((loaded) =>
			// Bytes of items deleted with no undo, or never saved.
			pruneMediaBlobs(loaded.map((item) => item.id)).catch((cause) =>
				console.error("Could not tidy stored media.", cause),
			),
		);
	}, [refresh]);
	useStorageChange(MEDIA_STORAGE_KEYS, () => void refresh());
	// A renamed or deleted tag must not stay selected as a filter.
	useStorageChange(TAG_STORAGE_KEYS, pruneTagFilters);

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
				<p className="pb-6 text-center font-instrument text-xl text-muted-foreground italic">
					Nothing matches.
				</p>
			)}
			<MediaMasonry
				items={visibleItems}
				renderItem={(item) => (
					<MediaCard key={item.id} item={item} onOpen={setOpenId} />
				)}
			/>
			<MediaLightbox
				items={visibleItems}
				openId={openId}
				onOpenChange={setOpenId}
			/>
		</main>
	);
};

export default MediaPage;
