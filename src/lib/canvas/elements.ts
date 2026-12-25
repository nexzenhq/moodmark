import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import type {
  FileId,
  OrderedExcalidrawElement,
} from "@excalidraw/excalidraw/element/types";
import {
  newMediaSize,
  newSiteSize,
  type Box,
  type BoxSize,
} from "@/lib/canvas/geometry";
import {
  DEFAULT_SITE_WIDTH,
  EMBED_PROPS,
  toCustomData,
  toItemLink,
} from "@/lib/canvas/item-data";
import { getPlayer } from "@/lib/canvas/players";
import type { Bookmark, MediaItem } from "@/types";
import type { CanvasItemData } from "@/types/canvas";

/** Something about to go on the canvas, before it has a place. */
export type NewItem = BoxSize &
  ({ fileId: FileId; data?: undefined } | { data: CanvasItemData });

type SiteSource = Pick<Bookmark, "id" | "url" | "title" | "ogImage">;

export const toSiteItem = (bookmark: SiteSource): NewItem => ({
  ...(getPlayer(bookmark.url)?.size ?? newSiteSize()),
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
  data: {
    kind: "linked-image",
    mediaId: item.id,
    url: item.url,
    pageUrl: item.pageUrl,
    title: item.title,
  },
});

const toSkeleton = (
  item: NewItem | undefined,
  box: Box,
): ExcalidrawElementSkeleton[] => {
  if (!item) return [];
  if (!item.data)
    return [{ type: "image", ...box, fileId: item.fileId, status: "saved" }];
  // An embed has no skeleton; a rectangle has all it needs.
  const link = toItemLink(item.data);
  const customData = toCustomData(item.data);
  return [{ type: "rectangle", ...box, link, customData }];
};

/** Excalidraw elements for items, each in its box. */
export const toElements = (items: readonly NewItem[], boxes: readonly Box[]) =>
  convertToExcalidrawElements(
    boxes.flatMap((box, index) => toSkeleton(items[index], box)),
  ).map((element) =>
    element.type === "rectangle" ? { ...element, ...EMBED_PROPS } : element,
  ) as OrderedExcalidrawElement[];
