import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { FileId } from "@excalidraw/excalidraw/element/types";
import { PLACEHOLDER_FILE_ID } from "@/lib/canvas/files";
import {
	newMediaSize,
	newSiteSize,
	type Box,
	type BoxSize,
} from "@/lib/canvas/geometry";
import { DEFAULT_SITE_WIDTH, toCustomData } from "@/lib/canvas/item-data";
import type { Bookmark, MediaItem } from "@/types";
import type { CanvasItemData } from "@/types/canvas";

/** Something about to go on the canvas, before it has a place. */
export type NewItem = BoxSize & { fileId: FileId; data?: CanvasItemData };

export const toSiteItem = (bookmark: Bookmark): NewItem => ({
	...newSiteSize(),
	fileId: PLACEHOLDER_FILE_ID,
	data: {
		kind: "site",
		bookmarkId: bookmark.id,
		url: bookmark.url,
		title: bookmark.title,
		ogImage: bookmark.ogImage || undefined,
		siteWidth: DEFAULT_SITE_WIDTH,
		mode: "auto",
	},
});

export const toVideoItem = (item: MediaItem): NewItem => ({
	...newMediaSize(item.width, item.height),
	fileId: PLACEHOLDER_FILE_ID,
	data: {
		kind: "video",
		mediaId: item.id,
		url: item.url,
		posterUrl: item.posterUrl,
		pageUrl: item.pageUrl,
		title: item.title,
	},
});

type LinkedImage = Pick<
	MediaItem,
	"id" | "url" | "pageUrl" | "title" | "width" | "height"
>;

export const toLinkedImageItem = (item: LinkedImage): NewItem => ({
	...newMediaSize(item.width, item.height),
	fileId: PLACEHOLDER_FILE_ID,
	data: {
		kind: "linked-image",
		mediaId: item.id,
		url: item.url,
		pageUrl: item.pageUrl,
		title: item.title,
	},
});

/** Excalidraw elements for items, each in its box. */
export const toElements = (items: readonly NewItem[], boxes: readonly Box[]) =>
	convertToExcalidrawElements(
		items.flatMap(({ fileId, data }, index) => {
			const box = boxes[index];
			if (!box) return [];
			return [
				{
					type: "image" as const,
					...box,
					fileId,
					...(data ? { customData: toCustomData(data) } : {}),
				},
			];
		}),
	).map((element) => ({ ...element, status: "saved" as const }));
