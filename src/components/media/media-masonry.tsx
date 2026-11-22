import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { MediaItem } from "@/types";

/** Columns are at least this wide; there are as many as fit. */
const MIN_COLUMN_WIDTH = 260;
const GAP = 24;
/** Card text under the media: title row, plus the tag row when there are tags. */
const CAPTION_HEIGHT = 64;
const TAGS_HEIGHT = 44;
/** Shape assumed for media whose size isn't known yet. */
const FALLBACK_RATIO = 3 / 4;

const estimateHeight = (item: MediaItem, columnWidth: number) => {
	const ratio =
		item.width && item.height ? item.height / item.width : FALLBACK_RATIO;
	return (
		columnWidth * ratio +
		CAPTION_HEIGHT +
		(item.tags.length > 0 ? TAGS_HEIGHT : 0)
	);
};

/**
 * Pinterest-style placement: items keep reading order left to right, each
 * going into the column that is currently shortest. Heights come from the
 * saved sizes, so placement is known before anything loads.
 */
const placeInColumns = (
	items: readonly MediaItem[],
	columnCount: number,
	columnWidth: number,
) => {
	const columns: MediaItem[][] = Array.from({ length: columnCount }, () => []);
	const heights = new Array<number>(columnCount).fill(0);
	for (const item of items) {
		const shortest = heights.indexOf(Math.min(...heights));
		columns[shortest]?.push(item);
		heights[shortest] =
			(heights[shortest] ?? 0) + estimateHeight(item, columnWidth) + GAP;
	}
	return columns;
};

type MediaMasonryProps = {
	items: readonly MediaItem[];
	renderItem: (item: MediaItem) => ReactNode;
};

export const MediaMasonry = ({ items, renderItem }: MediaMasonryProps) => {
	const [width, setWidth] = useState(0);

	// Column count follows the board's width, which only the DOM knows.
	const ref = useCallback((element: HTMLDivElement | null) => {
		if (!element) return;
		const observer = new ResizeObserver(([entry]) => {
			if (entry) setWidth(Math.floor(entry.contentRect.width));
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	const columnCount = Math.max(
		1,
		Math.floor((width + GAP) / (MIN_COLUMN_WIDTH + GAP)),
	);
	const columnWidth = (width - GAP * (columnCount - 1)) / columnCount;
	const columns = useMemo(
		() => placeInColumns(items, columnCount, columnWidth),
		[items, columnCount, columnWidth],
	);

	return (
		<div ref={ref} className="flex w-full items-start gap-6">
			{width > 0 &&
				columns.map((column, index) => (
					<div key={index} className="flex min-w-0 flex-1 flex-col gap-6">
						{column.map(renderItem)}
					</div>
				))}
		</div>
	);
};
