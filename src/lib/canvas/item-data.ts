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
