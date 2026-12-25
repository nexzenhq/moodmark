import type { MediaItem } from "@/types";
import { getMediaBlob } from "./blobs";
import { sniffImageType } from "./encode";
import { allowMediaOrigin } from "./referer-rules";
import { isHttpUrl } from "./save";

const FETCH_TIMEOUT_MS = 10_000;

export type MediaFileInfo = {
  /** Bytes; unknown when the site doesn't say. */
  size?: number;
  /** A MIME type such as "image/jpeg". */
  type?: string;
};

/** File extensions to types, for links whose site doesn't say. */
const EXTENSION_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  m4v: "video/mp4",
  ogv: "video/ogg",
};

const typeFromUrl = (url: string) => {
  try {
    const extension = new URL(url).pathname.split(".").pop()?.toLowerCase();
    return extension ? EXTENSION_TYPES[extension] : undefined;
  } catch {
    return undefined;
  }
};

/** A useful type: generic ones like octet-stream say nothing. */
const usefulType = (type: string | null | undefined) => {
  const clean = type?.split(";")[0]?.trim().toLowerCase();
  return clean && (clean.startsWith("image/") || clean.startsWith("video/"))
    ? clean
    : undefined;
};

const blobInfo = async (blob: Blob): Promise<MediaFileInfo> => ({
  size: blob.size,
  type:
    usefulType(blob.type) ||
    sniffImageType(new Uint8Array(await blob.slice(0, 512).arrayBuffer())) ||
    undefined,
});

/** Asks the site for the headers alone. */
const headInfo = async (url: string): Promise<MediaFileInfo> => {
  const response = await fetch(url, {
    method: "HEAD",
    credentials: "include",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) return {};
  const length = Number(response.headers.get("content-length"));
  return {
    size: length > 0 ? length : undefined,
    type: usefulType(response.headers.get("content-type")),
  };
};

/**
 * The size and type of what `url` (or the kept copy) holds. Images the site
 * won't describe are downloaded (usually from the cache, as the preview just
 * loaded them); videos never are, as they can be large.
 */
export const getMediaFileInfo = async (
  item: Pick<MediaItem, "id" | "kind" | "stored">,
  url: string,
): Promise<MediaFileInfo> => {
  if (item.stored) {
    const blob = await getMediaBlob(item.id);
    if (blob) return blobInfo(blob);
  }
  if (!isHttpUrl(url)) return {};

  await allowMediaOrigin(url);
  const fallbackType = typeFromUrl(url);
  const head = await headInfo(url).catch((): MediaFileInfo => ({}));
  if ((head.size && head.type) || item.kind === "video")
    return { size: head.size, type: head.type ?? fallbackType };

  try {
    const response = await fetch(url, {
      credentials: "include",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`The site answered ${response.status}.`);
    const info = await blobInfo(await response.blob());
    return { size: info.size, type: info.type ?? head.type ?? fallbackType };
  } catch {
    return { size: head.size, type: head.type ?? fallbackType };
  }
};

/** "image/jpeg" as "JPEG", "image/svg+xml" as "SVG". */
export const formatMediaType = (type: string) => {
  const subtype = type.split("/")[1] ?? type;
  if (subtype === "quicktime") return "MOV";
  return subtype.replace(/\+.*$/, "").replace(/^x-/, "").toUpperCase();
};
