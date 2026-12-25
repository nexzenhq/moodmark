/**
 * What a paste or drop on the board should save, tried in order:
 * 1. a URL from `text/uri-list`,
 * 2. the `<img src>` in `text/html`,
 * 3. image files (saved locally, since they have no URL).
 */
import { IMAGE_EXTENSION } from "@/lib/media/image-link";
import { isDataUrl, isHttpUrl } from "./save";

export type TransferSource =
  | { kind: "url"; url: string }
  | { kind: "files"; files: File[] };

const isSavableUrl = (url: string) => isHttpUrl(url) || isDataUrl(url);

const firstUriListUrl = (uriList: string) =>
  uriList
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith("#") && isSavableUrl(line));

const firstImageSrc = (html: string) => {
  if (!html) return undefined;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const src = doc.querySelector("img[src]")?.getAttribute("src")?.trim();
  return src && isSavableUrl(src) ? src : undefined;
};

export const imageFiles = (data: DataTransfer) =>
  Array.from(data.files).filter((file) => file.type.startsWith("image/"));

export const resolveTransfer = (
  data: DataTransfer,
): TransferSource | undefined => {
  const listed = firstUriListUrl(data.getData("text/uri-list"));
  const imageSrc = firstImageSrc(data.getData("text/html"));

  // A linked image drags as the link's page with the image in the HTML;
  // the image is what was meant.
  if (
    listed &&
    imageSrc &&
    listed !== imageSrc &&
    !IMAGE_EXTENSION.test(listed)
  )
    return { kind: "url", url: imageSrc };
  if (listed) return { kind: "url", url: listed };
  if (imageSrc) return { kind: "url", url: imageSrc };

  const files = imageFiles(data);
  return files.length > 0 ? { kind: "files", files } : undefined;
};

/**
 * During a drag only the types are readable. True when the drag carries a
 * link or an image file; JSON files and text selections are left alone.
 */
export const dragMayHoldImage = (data: DataTransfer | null) => {
  if (!data) return false;
  if (data.types.includes("text/uri-list")) return true;
  return Array.from(data.items).some(
    (item) => item.kind === "file" && item.type.startsWith("image/"),
  );
};
