/** Pure layout maths for the canvas, in scene coordinates. */
export type Box = { x: number; y: number; width: number; height: number };
export type BoxSize = { width: number; height: number };

export const ITEM_GAP = 40;
/** On-canvas width of a new site, and the longest side of new media. */
export const NEW_SITE_WIDTH = 640;
export const NEW_MEDIA_SIDE = 480;
const SITE_ASPECT = 16 / 10;
const FALLBACK_MEDIA_SIZE = { width: 480, height: 320 };

export const newSiteSize = (): BoxSize => ({
  width: NEW_SITE_WIDTH,
  height: NEW_SITE_WIDTH / SITE_ASPECT,
});

/** Never enlarged, and never longer than `NEW_MEDIA_SIDE` on either side. */
export const newMediaSize = (width?: number, height?: number): BoxSize => {
  if (!width || !height) return FALLBACK_MEDIA_SIZE;
  const scale = Math.min(1, NEW_MEDIA_SIDE / Math.max(width, height));
  return { width: width * scale, height: height * scale };
};

/**
 * Lays boxes out in balanced columns, in order, each in the shortest column.
 * Boxes keep their size; a column is as wide as the widest box. Returns each
 * box's new top left corner, relative to the block's own top left.
 */
export const layoutColumns = (
  sizes: readonly BoxSize[],
  gap = ITEM_GAP,
): { x: number; y: number }[] => {
  if (sizes.length === 0) return [];
  const columnWidth = Math.max(...sizes.map(({ width }) => width));
  const area = sizes.reduce(
    (total, { height }) => total + (columnWidth + gap) * (height + gap),
    0,
  );
  // Wider than tall, like the window it is shown in.
  const ideal = Math.round(Math.sqrt(area * 1.6) / (columnWidth + gap));
  const columnCount = Math.max(1, Math.min(sizes.length, ideal));
  const heights = Array.from({ length: columnCount }, () => 0);
  return sizes.map(({ height }) => {
    const column = heights.indexOf(Math.min(...heights));
    const y = heights[column] ?? 0;
    heights[column] = y + height + gap;
    return { x: column * (columnWidth + gap), y };
  });
};

export const boundsOf = (boxes: readonly Box[]): Box | null => {
  if (boxes.length === 0) return null;
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
};

/** The boxes `layoutColumns` gives these sizes, centered on a point. */
export const layoutAround = (
  sizes: readonly BoxSize[],
  centerX: number,
  centerY: number,
): Box[] => {
  const positions = layoutColumns(sizes);
  const boxes = sizes.map((size, index) => ({
    ...size,
    x: positions[index]?.x ?? 0,
    y: positions[index]?.y ?? 0,
  }));
  const bounds = boundsOf(boxes);
  if (!bounds) return [];
  return boxes.map((box) => ({
    ...box,
    x: box.x + centerX - bounds.width / 2,
    y: box.y + centerY - bounds.height / 2,
  }));
};

const overlaps = (a: Box, b: Box, gap: number) =>
  a.x < b.x + b.width + gap &&
  b.x < a.x + a.width + gap &&
  a.y < b.y + b.height + gap &&
  b.y < a.y + a.height + gap;

const MAX_RINGS = 12;

/**
 * Where to put a block so it covers nothing: its center point if that is
 * free, else the nearest free place in rings around it, else the center.
 */
export const findFreeCenter = (
  size: BoxSize,
  center: { x: number; y: number },
  taken: readonly Box[],
  gap = ITEM_GAP,
) => {
  const isFree = (x: number, y: number) => {
    const box = { ...size, x: x - size.width / 2, y: y - size.height / 2 };
    return !taken.some((other) => overlaps(box, other, gap * 0.9));
  };
  const stepX = size.width / 2 + gap;
  const stepY = size.height / 2 + gap;
  for (let ring = 0; ring <= MAX_RINGS; ring += 1) {
    const steps = Array.from({ length: ring * 2 + 1 }, (_, i) => i - ring);
    const spots = steps
      .flatMap((row) => steps.map((column) => ({ row, column })))
      .filter(({ row, column }) =>
        [Math.abs(row), Math.abs(column)].includes(ring),
      )
      // Beside before diagonal, right before left, below before above.
      .sort(
        (a, b) =>
          Math.abs(a.row) +
            Math.abs(a.column) -
            (Math.abs(b.row) + Math.abs(b.column)) ||
          b.column - a.column ||
          b.row - a.row,
      );
    for (const { row, column } of spots) {
      const x = center.x + column * stepX;
      const y = center.y + row * stepY;
      if (isFree(x, y)) return { x, y };
    }
  }
  return center;
};
