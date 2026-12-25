import type { BinaryFileData, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { FileId } from "@excalidraw/excalidraw/element/types";
import { readFile, writeFile } from "@/lib/canvas/db";
import { dataUrlToBlob, sniffImageType } from "@/lib/media/encode";

/** What Excalidraw's canvas shows for an item (`item-view.ts`): one clear pixel. */
export const PLACEHOLDER_FILE_ID = "moodmark-placeholder" as FileId;

const PLACEHOLDER_DATA_URL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export const PLACEHOLDER_FILE: BinaryFileData = {
  id: PLACEHOLDER_FILE_ID,
  mimeType: "image/gif",
  dataURL: PLACEHOLDER_DATA_URL as BinaryFileData["dataURL"],
  created: 0,
};

export const createPlaceholderImage = () => {
  const image = new Image();
  image.src = PLACEHOLDER_DATA_URL;
  return image;
};

const IMAGE_TYPES: readonly BinaryFileData["mimeType"][] = [
  "image/svg+xml",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/x-icon",
  "image/avif",
  "image/jfif",
];

export const hashBlob = async (blob: Blob) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await blob.arrayBuffer(),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("") as FileId;
};

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const imageTypeOf = async (blob: Blob) => {
  const type = blob.type.split(";")[0];
  const known = IMAGE_TYPES.find((candidate) => candidate === type);
  if (known) return known;
  const head = new Uint8Array(await blob.slice(0, 512).arrayBuffer());
  const sniffed = sniffImageType(head);
  return IMAGE_TYPES.find((candidate) => candidate === sniffed);
};

/** Excalidraw's form of an image. Throws when it isn't an image it can show. */
export const toBinaryFile = async (
  id: FileId,
  blob: Blob,
): Promise<BinaryFileData> => {
  const mimeType = await imageTypeOf(blob);
  if (!mimeType) throw new Error("This kind of image can't go on a canvas.");
  const typed =
    blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
  return {
    id,
    mimeType,
    dataURL: (await blobToDataUrl(typed)) as BinaryFileData["dataURL"],
    created: Date.now(),
  };
};

/** Stores an image's bytes and returns the file to add to the scene. */
export const storeImage = async (blob: Blob) => {
  const file = await toBinaryFile(await hashBlob(blob), blob);
  await writeFile(file.id, blob);
  return file;
};

export const loadFiles = async (ids: Iterable<string>) => {
  const files: BinaryFileData[] = [];
  for (const id of new Set(ids)) {
    if (id === PLACEHOLDER_FILE_ID) continue;
    const stored = await readFile(id);
    if (stored) files.push(await toBinaryFile(id as FileId, stored.blob));
  }
  return files;
};

/**
 * Saves the bytes of images Excalidraw added itself, such as ones pasted
 * along with copied elements. `saved` remembers what is already stored.
 */
export const saveNewFiles = async (
  ids: Iterable<string>,
  files: BinaryFiles,
  saved: Set<string>,
) => {
  for (const id of ids) {
    if (id === PLACEHOLDER_FILE_ID || saved.has(id)) continue;
    const file = files[id];
    if (!file) continue;
    if (!(await readFile(id)))
      await writeFile(id, await dataUrlToBlob(file.dataURL));
    saved.add(id);
  }
};
