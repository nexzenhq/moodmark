/** An X post is as big as its card, which is as tall as its text needs. */
import type { Box } from "@/lib/canvas/geometry";

/** X's own limits for a card. */
const MIN_POST_WIDTH = 250;
const MAX_POST_WIDTH = 550;

type TurnedBox = Box & { angle: number };

/**
 * A post's box made as big as its card. The corner or side across from the
 * `handle` that is dragged stays where it was in `from`, rotation included;
 * without a handle that is the top left corner.
 */
export const fitPost = (
  box: TurnedBox,
  cardHeight: number | undefined,
  from: TurnedBox = box,
  handle: unknown = "se",
): Box => {
  const sides = typeof handle === "string" ? handle : "se";
  const width = Math.min(MAX_POST_WIDTH, Math.max(MIN_POST_WIDTH, box.width));
  const height = cardHeight ?? box.height;
  const toRight = sides.includes("w") ? 0.5 : -0.5;
  const toBottom = sides.includes("n") ? 0.5 : -0.5;
  const cos = Math.cos(from.angle);
  const sin = Math.sin(from.angle);
  // How far the middle moves, for what stays to stay.
  const dx = toRight * (from.width - width);
  const dy = toBottom * (from.height - height);
  const centerX = from.x + from.width / 2 + dx * cos - dy * sin;
  const centerY = from.y + from.height / 2 + dx * sin + dy * cos;
  return { x: centerX - width / 2, y: centerY - height / 2, width, height };
};
