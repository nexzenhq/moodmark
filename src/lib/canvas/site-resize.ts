/**
 * Dragging a site's side changes the window its page is laid out in, at the
 * same scale. Dragging a corner scales the whole site. Shift swaps the two.
 */
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import {
	toCanvasItem,
	toCanvasItemData,
	toCustomData,
} from "@/lib/canvas/item-data";
import { getItemPlayer } from "@/lib/canvas/players";

const SIDES: readonly unknown[] = ["n", "e", "s", "w"];

export const isSide = (handle: unknown) => SIDES.includes(handle);

type ResizeStart = Pick<
	ExcalidrawElement,
	"type" | "link" | "width" | "customData"
>;

/**
 * The `customData` of a site resized by a side, from how it was when the drag
 * began, or `null` when it is not a site. Its width stays as it was when only
 * its height changed, or when the whole site was scaled.
 */
export const resizeSiteData = (
	start: ResizeStart,
	width: number,
	scaled: boolean,
) => {
	const data = toCanvasItem(start);
	if (data?.kind !== "site") return null;
	// A player is as wide as it is drawn.
	if (getItemPlayer(data)) return null;
	const ratio = scaled || start.width <= 0 ? 1 : width / start.width;
	const customData = {
		...start.customData,
		...toCustomData({ ...data, siteWidth: data.siteWidth * ratio }),
	};
	// Read back, which rounds the width and keeps it within its limits.
	const resized = toCanvasItemData(customData);
	return resized && { ...customData, ...toCustomData(resized) };
};
