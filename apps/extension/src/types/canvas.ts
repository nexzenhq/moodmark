/** How a moodmark on a canvas picks between its screenshot and its live site. */
export type CanvasSiteMode = "auto" | "live" | "static";

/**
 * What a canvas element stands for, kept in its Excalidraw `customData`
 * under `moodmark`. It carries its own link and title, so it still shows
 * after the moodmark or media item it came from is deleted. The element is a
 * web embed whose `link` has the last word on the address (`toCanvasItem`).
 */
export type CanvasSiteData = {
  kind: "site";
  bookmarkId: string;
  url: string;
  title: string;
  /** Fallback picture for a site with no screenshot. */
  ogImage?: string;
  /** Width the site is laid out at, in CSS pixels, before scaling. */
  siteWidth: number;
  mode: CanvasSiteMode;
};

export type CanvasVideoData = {
  kind: "video";
  mediaId: string;
  /** Empty for videos with no direct link: only their page can be opened. */
  url: string;
  posterUrl?: string;
  pageUrl?: string;
  title: string;
};

/** An image whose bytes could not be copied, shown from its link. */
export type CanvasLinkedImageData = {
  kind: "linked-image";
  mediaId: string;
  url: string;
  pageUrl?: string;
  title: string;
};

/** Items drawn by our own layer, under a transparent Excalidraw element. */
export type CanvasItemData =
  | CanvasSiteData
  | CanvasVideoData
  | CanvasLinkedImageData;

/** A plain board color; Excalidraw's own background stays transparent. */
export type CanvasBoard = {
  id: string;
  name: string;
  background: string;
  createdAt: number;
  updatedAt: number;
};
