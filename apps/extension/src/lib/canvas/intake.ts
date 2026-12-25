import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import { getBookmarks } from "@/lib/bookmarks/storage";
import {
  toLinkedImageItem,
  toSiteItem,
  toVideoItem,
  type NewItem,
} from "@/lib/canvas/elements";
import { storeImage } from "@/lib/canvas/files";
import { newMediaSize } from "@/lib/canvas/geometry";
import { getMediaBlob } from "@/lib/media/blobs";
import {
  dataUrlToBlob,
  MAX_STORED_BYTES,
  prepareImageForStorage,
} from "@/lib/media/encode";
import { allowMediaOrigin } from "@/lib/media/referer-rules";
import {
  fetchImageBlob,
  isDataUrl,
  isHttpUrl,
  probeImageUrl,
} from "@/lib/media/save";
import { getMediaItems } from "@/lib/media/storage";
import { isImageLink } from "@/lib/media/image-link";
import type { MediaItem } from "@/types";

export type Intake = {
  items: NewItem[];
  files: BinaryFileData[];
  failed: number;
};

const inOrder = <T extends { id: string }>(
  entries: readonly T[],
  ids: readonly string[],
) => {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  return ids.flatMap((id) => byId.get(id) ?? []);
};

const readMediaBytes = async (item: MediaItem) => {
  const stored = item.stored ? await getMediaBlob(item.id) : undefined;
  if (stored) return stored;
  if (!isHttpUrl(item.url)) return undefined;
  await allowMediaOrigin(item.url);
  return fetchImageBlob(item.url);
};

/** Through an `<img>`, which unlike `createImageBitmap` also reads SVG. */
const readNaturalSize = async (blob: Blob) => {
  const url = URL.createObjectURL(blob);
  try {
    return await probeImageUrl(url);
  } finally {
    URL.revokeObjectURL(url);
  }
};

/** A board keeps its own copy, so deleting the media never empties it. */
const toImageItem = async (blob: Blob) => {
  const file = await storeImage(blob);
  const { width, height } = await readNaturalSize(blob);
  return { file, item: { ...newMediaSize(width, height), fileId: file.id } };
};

export const intakeMedia = async (
  media: readonly MediaItem[],
): Promise<Intake> => {
  const intake: Intake = { items: [], files: [], failed: 0 };
  // One at a time, so memory stays flat with many large images.
  for (const entry of media) {
    if (entry.kind === "video") {
      intake.items.push(toVideoItem(entry));
      continue;
    }
    try {
      const bytes = await readMediaBytes(entry);
      if (!bytes || bytes.size > MAX_STORED_BYTES)
        throw new Error("No copy of this image can be kept.");
      const { file, item } = await toImageItem(bytes);
      intake.files.push(file);
      intake.items.push(item);
    } catch {
      // The site won't share its bytes; show the link itself instead.
      if (isHttpUrl(entry.url)) intake.items.push(toLinkedImageItem(entry));
      else intake.failed += 1;
    }
  }
  return intake;
};

export const intakeFromLibrary = async (
  kind: "site" | "media",
  ids: readonly string[],
): Promise<Intake> => {
  if (kind === "media") return intakeMedia(inOrder(await getMediaItems(), ids));
  const bookmarks = inOrder(await getBookmarks(), ids);
  return { items: bookmarks.map(toSiteItem), files: [], failed: 0 };
};

/** Pasted or dropped images. They stay on the canvas, out of the library. */
export const intakeImages = async (blobs: readonly Blob[]): Promise<Intake> => {
  const intake: Intake = { items: [], files: [], failed: 0 };
  for (const blob of blobs) {
    try {
      const prepared = await prepareImageForStorage(blob);
      const { file, item } = await toImageItem(prepared.blob);
      intake.files.push(file);
      intake.items.push(item);
    } catch (cause) {
      console.warn("Could not add an image to the canvas.", cause);
      intake.failed += 1;
    }
  }
  return intake;
};

/**
 * An image dragged from a web page, kept as a copy. A site that won't share
 * its bytes gets a linked image; a link that isn't an image is refused.
 */
export const intakeImageUrl = async (url: string): Promise<Intake> => {
  if (isDataUrl(url)) return intakeImages([await dataUrlToBlob(url)]);
  await allowMediaOrigin(url);
  const blob = await fetchImageBlob(url).catch(() => undefined);
  const copied = blob && (await intakeImages([blob]));
  if (copied && copied.items.length > 0) return copied;
  try {
    const size = await probeImageUrl(url);
    const item = toLinkedImageItem({ id: "", url, title: "", ...size });
    return { items: [item], files: [], failed: 0 };
  } catch {
    return { items: [], files: [], failed: 1 };
  }
};

/**
 * Pasted addresses. An image's becomes the image, and any other a site: one
 * that is saved comes with its title and picture.
 */
export const intakeLinks = async (urls: readonly string[]): Promise<Intake> => {
  const bookmarks = await getBookmarks();
  const intakes = await Promise.all(
    urls.map(async (url): Promise<Intake> => {
      // A page can be named like an image, as on GitHub: it is a site.
      const image = isImageLink(url) && (await intakeImageUrl(url));
      if (image && image.items.length > 0) return image;
      const saved = bookmarks.find(
        (bookmark) =>
          URL.canParse(bookmark.url) &&
          new URL(bookmark.url).href === new URL(url).href,
      );
      const site = toSiteItem(saved ?? { id: "", url, title: "", ogImage: "" });
      return { items: [site], files: [], failed: 0 };
    }),
  );
  return {
    items: intakes.flatMap(({ items }) => items),
    files: intakes.flatMap(({ files }) => files),
    failed: 0,
  };
};
