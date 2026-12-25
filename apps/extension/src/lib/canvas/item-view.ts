/**
 * Excalidraw paints embeds after everything else, so nothing could be drawn
 * over a site. To its canvas, each item is shown as an image instead, of one
 * clear pixel: painted in its layer, where `cut-outs.ts` erases its area. The
 * scene itself keeps the embed.
 */
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { PLACEHOLDER_FILE_ID } from "@/lib/canvas/files";
import { toCanvasItem } from "@/lib/canvas/item-data";

const IMAGE_PROPS = {
  type: "image",
  fileId: PLACEHOLDER_FILE_ID,
  status: "saved",
  scale: [1, 1],
  crop: null,
  // Excalidraw would draw its own link icon; a site has ours.
  link: null,
  roundness: null,
} as const;

type View = { version: number; element: ExcalidrawElement };

export const createItemViews = () => {
  const views = new WeakMap<ExcalidrawElement, View>();

  return (element: ExcalidrawElement): ExcalidrawElement => {
    if (element.type !== "embeddable") return element;
    const known = views.get(element);
    if (known?.version === element.version) return known.element;
    const { version } = element;
    if (!toCanvasItem(element)) {
      views.set(element, { version, element });
      return element;
    }
    const image = { ...element, ...IMAGE_PROPS } as ExcalidrawElement;
    // Excalidraw keeps a painted canvas per object; one that only moved
    // stays the same object, so a drag doesn't paint it anew.
    const previous = known?.element;
    const view =
      previous?.type === "image" &&
      previous.width === image.width &&
      previous.height === image.height
        ? Object.assign(previous, image)
        : image;
    views.set(element, { version, element: view });
    return view;
  };
};
