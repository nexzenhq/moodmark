import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { boundsOf, layoutColumns, type Box } from "@/lib/canvas/geometry";

type Arrow = Extract<ExcalidrawElement, { type: "arrow" }>;

/** Ties rows together when reading order is worked out. */
const ROW_HEIGHT = 120;

const isArrow = (element: ExcalidrawElement): element is Arrow =>
  element.type === "arrow";

const isBoundArrow = (element: ExcalidrawElement) =>
  isArrow(element) &&
  (element.startBinding !== null || element.endBinding !== null);

const toBox = ({ x, y, width, height, angle }: ExcalidrawElement): Box => {
  if (!angle) return { x, y, width, height };
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const boxWidth = width * cos + height * sin;
  const boxHeight = width * sin + height * cos;
  return {
    x: x + (width - boxWidth) / 2,
    y: y + (height - boxHeight) / 2,
    width: boxWidth,
    height: boxHeight,
  };
};

/** Lines and drawings are described by points, which may go negative. */
const toDrawnBox = (element: ExcalidrawElement): Box => {
  if (!("points" in element)) return toBox(element);
  const xs = element.points.map(([x]) => element.x + x);
  const ys = element.points.map(([, y]) => element.y + y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return toBox({
    ...element,
    x,
    y,
    width: Math.max(...xs) - x,
    height: Math.max(...ys) - y,
  });
};

/**
 * Elements that move as one: a frame with its contents, the outermost group,
 * or a shape with the text inside it.
 */
const unitIdOf = (
  element: ExcalidrawElement,
  byId: ReadonlyMap<string, ExcalidrawElement>,
): string => {
  if (element.frameId && byId.has(element.frameId)) return element.frameId;
  const container =
    element.type === "text" && element.containerId
      ? byId.get(element.containerId)
      : undefined;
  if (container) return unitIdOf(container, byId);
  return element.groupIds.at(-1) ?? element.id;
};

type Offset = { dx: number; dy: number };
const NO_OFFSET: Offset = { dx: 0, dy: 0 };

/** Moves each end of a connected arrow with what it points at. */
const moveArrow = (arrow: Arrow, start: Offset, end: Offset) => {
  const dx = end.dx - start.dx;
  const dy = end.dy - start.dy;
  const last = arrow.points.length - 1;
  const [endX, endY] = arrow.points[last] ?? [0, 0];
  const toX = endX + dx;
  const toY = endY + dy;
  const points = arrow.elbowed
    ? [
        [0, 0],
        [toX / 2, 0],
        [toX / 2, toY],
        [toX, toY],
      ]
    : arrow.points.map(([x, y], index) => {
        const share = last > 0 ? index / last : 0;
        return [x + dx * share, y + dy * share];
      });
  const xs = points.map(([x = 0]) => x);
  const ys = points.map(([, y = 0]) => y);
  return {
    x: arrow.x + start.dx,
    y: arrow.y + start.dy,
    points: points as unknown as Arrow["points"],
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
};

export type ElementMove = Partial<
  Pick<Arrow, "x" | "y" | "points" | "width" | "height">
>;

/**
 * Tidies elements into balanced columns, in reading order, starting where
 * their top left corner is now. Returns each moved element's change.
 * `selectedIds` empty means the whole board. Connected arrows follow.
 */
export const organizeElements = (
  elements: readonly ExcalidrawElement[],
  selectedIds: ReadonlySet<string>,
): Map<string, ElementMove> => {
  const shown = elements.filter(({ isDeleted }) => !isDeleted);
  const byId = new Map(shown.map((element) => [element.id, element]));
  const units = new Map<string, ExcalidrawElement[]>();
  for (const element of shown) {
    if (isBoundArrow(element) || element.locked) continue;
    const container =
      element.type === "text" && element.containerId
        ? byId.get(element.containerId)
        : undefined;
    // An arrow's label follows the arrow.
    if (container && isBoundArrow(container)) continue;
    const unitId = unitIdOf(element, byId);
    units.set(unitId, [...(units.get(unitId) ?? []), element]);
  }

  const boxes = [...units.values()].flatMap((members) => {
    const wanted =
      selectedIds.size === 0 || members.some(({ id }) => selectedIds.has(id));
    const box = wanted && boundsOf(members.map(toDrawnBox));
    return box ? [{ members, box }] : [];
  });
  const origin = boundsOf(boxes.map(({ box }) => box));
  if (!origin) return new Map();

  boxes.sort(
    (a, b) => Math.round((a.box.y - b.box.y) / ROW_HEIGHT) || a.box.x - b.box.x,
  );
  const positions = layoutColumns(boxes.map(({ box }) => box));
  const offsets = new Map<string, Offset>();
  const moves = new Map<string, ElementMove>();
  boxes.forEach(({ members, box }, index) => {
    const position = positions[index];
    if (!position) return;
    const dx = origin.x + position.x - box.x;
    const dy = origin.y + position.y - box.y;
    for (const element of members) {
      offsets.set(element.id, { dx, dy });
      if (dx || dy)
        moves.set(element.id, { x: element.x + dx, y: element.y + dy });
    }
  });

  for (const element of shown) {
    if (!isArrow(element) || !isBoundArrow(element) || element.locked) continue;
    const start = element.startBinding
      ? offsets.get(element.startBinding.elementId)
      : undefined;
    const end = element.endBinding
      ? offsets.get(element.endBinding.elementId)
      : undefined;
    if (!start && !end) continue;
    // A loose end stays with the end that is attached.
    const startMove = start ?? (element.startBinding ? NO_OFFSET : end!);
    const endMove = end ?? (element.endBinding ? NO_OFFSET : start!);
    moves.set(element.id, moveArrow(element, startMove, endMove));
    for (const bound of element.boundElements ?? []) {
      const label = byId.get(bound.id);
      if (label?.type !== "text") continue;
      moves.set(label.id, {
        x: label.x + (startMove.dx + endMove.dx) / 2,
        y: label.y + (startMove.dy + endMove.dy) / 2,
      });
    }
  }
  return moves;
};
