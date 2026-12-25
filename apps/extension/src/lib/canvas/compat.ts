/**
 * Elements as they come in, from storage, a backup or the clipboard, made
 * into ones this version of Excalidraw and Moodmark know. Anything that will
 * read elements, such as opening a `.excalidraw` file, goes through here
 * before `restoreElements`, which drops the types it doesn't know.
 */
import type { StoredElement } from "@/lib/canvas/db";
import { PLACEHOLDER_FILE_ID } from "@/lib/canvas/files";
import {
  EMBED_PROPS,
  toCanvasItemData,
  toItemLink,
} from "@/lib/canvas/item-data";

/**
 * Sites, videos and linked images used to be images showing one clear pixel,
 * which other Excalidraws could show nothing of. Boards and backups from
 * then still hold them.
 */
const fromPlaceholder = (element: StoredElement): StoredElement => {
  if (element.type !== "image" || element.fileId !== PLACEHOLDER_FILE_ID)
    return element;
  const data = toCanvasItemData(element.customData);
  if (!data) return element;
  const { fileId: _, status: _status, scale: _scale, ...rest } = element;
  const { crop: _crop, ...base } = rest;
  return { ...base, ...EMBED_PROPS, link: toItemLink(data) };
};

/**
 * TODO(excalidraw > 0.18.1): delete this. excalidraw.com has sticky notes,
 * but the latest stable package doesn't know them and drops them, so they
 * come in as filled rectangles with their text. The next stable release
 * should have them natively; a test in `canvas.test.ts` fails once it does.
 */
const fromStickyNote = (element: StoredElement): StoredElement => {
  if (element.type === "stickynote") {
    const { baseHeight: _, ...rest } = element;
    return { ...rest, type: "rectangle", fillStyle: "solid" };
  }
  if (element.type === "text" && "baseFontSize" in element) {
    const { baseFontSize: _, ...rest } = element;
    return { ...rest, type: "text" };
  }
  return element;
};

export const toKnownElements = (
  elements: readonly StoredElement[],
): StoredElement[] =>
  elements.map((element) => fromStickyNote(fromPlaceholder(element)));
