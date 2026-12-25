/**
 * Turning a URL or a file into a saved image. Shared by paste and drop on
 * the board and by the save window.
 *
 * Saves are link-only unless asked otherwise. Bytes are stored for files
 * with no URL, for `data:` URLs, and for "Keep a copy"; a copy that can't be
 * fetched (403, hotlink blocking) falls back to the link.
 */
import type { MediaSaveMode } from "@/lib/preferences";
import type { MediaItem } from "@/types";
import {
  dataUrlToBlob,
  MediaTooLargeError,
  prepareImageForStorage,
  readImageSize,
} from "./encode";
import { allowMediaOrigin } from "./referer-rules";
import { addMediaItem, createMediaId } from "./storage";

const PROBE_TIMEOUT_MS = 10_000;
const FETCH_TIMEOUT_MS = 20_000;

export type SaveDetails = {
  title?: string;
  tags?: string[];
  favourite?: boolean;
  pageUrl?: string;
  /** Known size, e.g. read from the page; skips loading the image again. */
  width?: number;
  height?: number;
  /**
   * The URL came from an image element (the context menu), so a link that
   * won't load here is still saved. Pasted and dropped links must load.
   */
  fromImageElement?: boolean;
};

export type SaveResult = {
  item: MediaItem;
  /** "Keep a copy" was asked for but only the link could be saved. */
  fellBackToLink: boolean;
};

export const isHttpUrl = (url: string) => /^https?:\/\//i.test(url);
export const isDataUrl = (url: string) => /^data:/i.test(url);

const newItem = (details: SaveDetails, url: string): MediaItem => ({
  id: createMediaId(),
  kind: "image",
  url,
  pageUrl: details.pageUrl || undefined,
  title: details.title?.trim() ?? "",
  tags: details.tags ?? [],
  favourite: details.favourite ?? false,
  stored: false,
  width: details.width,
  height: details.height,
  createdAt: Date.now(),
});

/** Loads the link as an image to read its size; rejects if it isn't one. */
export const probeImageUrl = (url: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => {
      image.src = "";
      reject(new Error("The image took too long to load."));
    }, PROBE_TIMEOUT_MS);
    image.onload = () => {
      clearTimeout(timer);
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      clearTimeout(timer);
      reject(new Error("That link didn't load as an image."));
    };
    image.src = url;
  });

/** Fetches an image's bytes; throws on HTTP errors and non-image replies. */
export const fetchImageBlob = async (url: string) => {
  const response = await fetch(url, {
    credentials: "include",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`The site answered ${response.status}.`);
  const blob = await response.blob();
  const type = blob.type.toLowerCase();
  if (type && !type.startsWith("image/") && type !== "application/octet-stream")
    throw new Error("The link isn't an image.");
  return blob;
};

/** Stores the bytes, re-encoded per `encode.ts`. */
export const saveImageBlob = async (
  blob: Blob,
  details: SaveDetails,
  url = "",
  id?: string,
): Promise<SaveResult> => {
  const prepared = await prepareImageForStorage(blob);
  const size =
    prepared.width && prepared.height
      ? { width: prepared.width, height: prepared.height }
      : await readImageSize(prepared.blob);
  const item: MediaItem = {
    ...newItem(details, url),
    ...(id ? { id } : {}),
    ...size,
    stored: true,
  };
  await addMediaItem(item, prepared.blob);
  return { item, fellBackToLink: false };
};

/**
 * Saves an image link. `data:` URLs are always stored (the link is the
 * bytes); "copy" stores a fetched copy and falls back to the link.
 */
export const saveImageUrl = async (
  url: string,
  details: SaveDetails,
  mode: MediaSaveMode,
): Promise<SaveResult> => {
  if (isDataUrl(url)) return saveImageBlob(await dataUrlToBlob(url), details);
  if (!isHttpUrl(url)) throw new Error("Only web links can be saved.");
  await allowMediaOrigin(url);

  if (mode === "copy") {
    try {
      // The link is kept as the source, so the original stays reachable.
      return await saveImageBlob(await fetchImageBlob(url), details, url);
    } catch (cause) {
      if (cause instanceof MediaTooLargeError) throw cause;
      console.warn("Could not keep a copy; saving the link.", cause);
      const result = await saveImageLink(url, details);
      return { ...result, fellBackToLink: true };
    }
  }

  return saveImageLink(url, details);
};

const saveImageLink = async (
  url: string,
  details: SaveDetails,
): Promise<SaveResult> => {
  const size =
    details.width && details.height
      ? { width: details.width, height: details.height }
      : await probeImageUrl(url).catch((cause: unknown) => {
          if (details.fromImageElement) return {};
          throw cause;
        });
  const item = { ...newItem(details, url), ...size };
  await addMediaItem(item);
  return { item, fellBackToLink: false };
};
