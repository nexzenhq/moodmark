import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { MediaItem } from "@/types";

/** Narrow windows drop columns rather than go below this width. */
const MIN_COLUMN_WIDTH = 180;
const GAP = 24;
/** Card text under the media: title row, plus the tag row when there are tags. */
const CAPTION_HEIGHT = 44;
const TAGS_HEIGHT = 34;
/** Shape assumed for media whose size isn't known yet. */
const FALLBACK_RATIO = 3 / 4;

/** Height before a card has been measured, from its saved size. */
const estimateHeight = (item: MediaItem, columnWidth: number) => {
  const ratio =
    item.width && item.height ? item.height / item.width : FALLBACK_RATIO;
  return (
    columnWidth * ratio +
    CAPTION_HEIGHT +
    (item.tags.length > 0 ? TAGS_HEIGHT : 0)
  );
};

type Placement = { x: number; y: number };

/**
 * Pinterest-style placement: items keep reading order left to right, each
 * going into the column that is currently shortest.
 *
 * Columns are chosen from each item's saved shape, never from measured
 * heights, so hiding titles, buttons or tags (which change heights by a few
 * pixels) can't send cards to other columns. Measured heights only stack
 * the cards within their column.
 */
const placeItems = (
  items: readonly MediaItem[],
  heights: ReadonlyMap<string, number>,
  columnCount: number,
  columnWidth: number,
) => {
  const estimatedHeights = Array.from({ length: columnCount }, () => 0);
  const columnHeights = Array.from({ length: columnCount }, () => 0);
  const placements = new Map<string, Placement>();
  for (const item of items) {
    const column = estimatedHeights.indexOf(Math.min(...estimatedHeights));
    const estimate = estimateHeight(item, columnWidth);
    estimatedHeights[column] = (estimatedHeights[column] ?? 0) + estimate + GAP;
    const y = columnHeights[column] ?? 0;
    placements.set(item.id, { x: column * (columnWidth + GAP), y });
    columnHeights[column] = y + (heights.get(item.id) ?? estimate) + GAP;
  }
  return {
    placements,
    height: Math.max(0, Math.max(...columnHeights) - GAP),
  };
};

type MediaMasonryProps = {
  items: readonly MediaItem[];
  /** The chosen number of columns. */
  columns: number;
  renderItem: (item: MediaItem) => ReactNode;
};

/**
 * Every card sits in one parent and is moved by position, so a card that
 * changes column (a size correction, an add or delete above it) keeps its
 * element: loaded images stay loaded and playing videos keep playing.
 */
export const MediaMasonry = ({
  items,
  columns,
  renderItem,
}: MediaMasonryProps) => {
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  );

  // One observer measures every card; heights only the DOM knows.
  const [cardObserver] = useState(
    () =>
      new ResizeObserver((entries) => {
        setHeights((current) => {
          let next: Map<string, number> | undefined;
          for (const entry of entries) {
            const id = (entry.target as HTMLElement).dataset.mediaId;
            const height = Math.round(entry.borderBoxSize[0]?.blockSize ?? 0);
            if (!id || current.get(id) === height) continue;
            next ??= new Map(current);
            next.set(id, height);
          }
          return next ?? current;
        });
      }),
  );

  // Column count follows the board's width.
  const containerRef = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry) setWidth(Math.floor(entry.contentRect.width));
      });
      observer.observe(element);
      return () => {
        observer.disconnect();
        cardObserver.disconnect();
      };
    },
    [cardObserver],
  );

  const cardRef = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      cardObserver.observe(element);
      return () => cardObserver.unobserve(element);
    },
    [cardObserver],
  );

  const columnCount = Math.max(
    1,
    Math.min(columns, Math.floor((width + GAP) / (MIN_COLUMN_WIDTH + GAP))),
  );
  const columnWidth = (width - GAP * (columnCount - 1)) / columnCount;
  const layout = useMemo(
    () => placeItems(items, heights, columnCount, columnWidth),
    [items, heights, columnCount, columnWidth],
  );

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: layout.height }}
    >
      {width > 0 &&
        items.map((item) => {
          const placement = layout.placements.get(item.id);
          return (
            <div
              key={item.id}
              ref={cardRef}
              data-media-id={item.id}
              className="absolute top-0 left-0"
              style={{
                width: columnWidth,
                transform: `translate(${placement?.x ?? 0}px, ${placement?.y ?? 0}px)`,
              }}
            >
              {renderItem(item)}
            </div>
          );
        })}
    </div>
  );
};
