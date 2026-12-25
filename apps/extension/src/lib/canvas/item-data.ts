import { getPlayer } from "@/lib/canvas/players";
import type { CanvasItemData, CanvasSiteMode } from "@/types/canvas";

const SITE_MODES: readonly CanvasSiteMode[] = ["auto", "live", "static"];
export const DEFAULT_SITE_WIDTH = 1440;
const MIN_SITE_WIDTH = 240;
const MAX_SITE_WIDTH = 3840;

const toText = (value: unknown) => (typeof value === "string" ? value : "");

/** Only web links: canvas data can come from an imported file. */
const toWebUrl = (value: unknown) => {
  const url = toText(value).trim();
  return /^https?:\/\//i.test(url) && URL.canParse(url) ? url : "";
};

const toSiteWidth = (value: unknown) => {
  const width = Number(value);
  if (!Number.isFinite(width)) return DEFAULT_SITE_WIDTH;
  return Math.round(Math.min(MAX_SITE_WIDTH, Math.max(MIN_SITE_WIDTH, width)));
};

/**
 * Clean item data from an element's `customData`, or `null` when the element
 * is a plain drawing or its data is unusable.
 */
export const toCanvasItemData = (
  customData: unknown,
): CanvasItemData | null => {
  if (customData === null || typeof customData !== "object") return null;
  const value = (customData as Record<string, unknown>).moodmark;
  if (value === null || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  const url = toWebUrl(data.url);
  const title = toText(data.title);

  if (data.kind === "site") {
    if (!url) return null;
    return {
      kind: "site",
      bookmarkId: toText(data.bookmarkId),
      url,
      title,
      ogImage: toWebUrl(data.ogImage) || undefined,
      siteWidth: toSiteWidth(data.siteWidth),
      mode: SITE_MODES.find((mode) => mode === data.mode) ?? "auto",
    };
  }

  const mediaId = toText(data.mediaId);
  const pageUrl = toWebUrl(data.pageUrl) || undefined;
  if (data.kind === "video") {
    const posterUrl = toWebUrl(data.posterUrl) || undefined;
    if (!url && !posterUrl && !pageUrl) return null;
    return { kind: "video", mediaId, url, posterUrl, pageUrl, title };
  }
  if (data.kind === "linked-image")
    return url ? { kind: "linked-image", mediaId, url, pageUrl, title } : null;
  return null;
};

/** The `customData` to store on an element for an item. */
export const toCustomData = (data: CanvasItemData) => ({ moodmark: data });

/**
 * What an item is to Excalidraw: a web embed, with no look of its own. Other
 * Excalidraws show it as one, and hand its `customData` back untouched.
 */
export const EMBED_PROPS = {
  type: "embeddable",
  strokeColor: "transparent",
  backgroundColor: "transparent",
  roundness: { type: 3 },
} as const;

/**
 * A web address in the form Excalidraw stores unchanged: it escapes quotes,
 * and reads the `&#` before an anchor as a character code.
 */
const toLink = (url: string) => new URL(url).href.replace(/&+#/g, "#");

/** The addresses in pasted text, if there is nothing else in it. */
export const toPastedLinks = (text: string) => {
  const lines = text.split(/\s+/).filter(Boolean);
  return lines.every(toWebUrl) ? lines : [];
};

/** The address an item has in its element's `link`, for other Excalidraws. */
export const toItemLink = (data: CanvasItemData) => {
  if (data.kind === "site") return toLink(data.url);
  const url =
    data.pageUrl || data.url || ("posterUrl" in data && data.posterUrl);
  return url ? toLink(url) : "";
};

type ItemElement = {
  type: string;
  width: number;
  link?: unknown;
  customData?: unknown;
};

/**
 * The item an element stands for, if it is one. Its `link` decides the
 * address: an embed made elsewhere, or whose link was edited there, is a site
 * at that address, laid out as wide as it is drawn.
 */
export const toCanvasItem = ({
  type,
  width,
  link,
  customData,
}: ItemElement): CanvasItemData | null => {
  const url = toWebUrl(link);
  if (type !== "embeddable" || !url) return null;
  const data = toCanvasItemData(customData);
  const site: CanvasItemData = {
    kind: "site",
    bookmarkId: "",
    url: toLink(url),
    title: "",
    ogImage: undefined,
    siteWidth: toSiteWidth(width),
    mode: "auto",
  };
  if (data && toItemLink(data) === toLink(url)) {
    // A video whose file can't be had, but that its site has a player for.
    if (data.kind !== "video" || data.url || !getPlayer(url)) return data;
    return { ...site, title: data.title, ogImage: data.posterUrl };
  }
  if (data?.kind !== "site") return site;
  return { ...site, siteWidth: data.siteWidth, mode: data.mode };
};

/** Whether our own layer draws this element. */
export const isItem = (element: ItemElement) => toCanvasItem(element) !== null;

/**
 * The `customData` an embed needs to be the item it stands for, or `null`
 * when it has it, or isn't one.
 */
export const toAdoptedData = (element: ItemElement) => {
  const item = toCanvasItem(element);
  const data = toCanvasItemData(element.customData);
  if (!item || (data && toItemLink(data) === toItemLink(item))) return null;
  return { ...(element.customData as object), ...toCustomData(item) };
};
