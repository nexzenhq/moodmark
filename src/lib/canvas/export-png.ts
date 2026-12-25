/**
 * PNG export. Sites, videos and linked images are not part of Excalidraw's
 * scene, so each is swapped for a picture of itself first: its screenshot,
 * poster or image, else a plain card with its title.
 */
import { exportToBlob } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  FileId,
  NonDeleted,
  NonDeletedExcalidrawElement,
} from "@excalidraw/excalidraw/element/types";
import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import { getSiteShot, loadSiteShots } from "@/lib/bookmarks/site-shots";
import { boundsOf } from "@/lib/canvas/geometry";
import { toBinaryFile } from "@/lib/canvas/files";
import { getItemPlayer } from "@/lib/canvas/players";
import { toCanvasItem } from "@/lib/canvas/item-data";
import { getSitePicture } from "@/lib/canvas/site-pictures";
import { siteShotLayout } from "@/lib/canvas/site-shot";
import { allowMediaOrigin } from "@/lib/media/referer-rules";
import { fetchImageBlob } from "@/lib/media/save";
import type { CanvasItemData } from "@/types/canvas";

const EXPORT_PADDING = 24;
const EXPORT_SCALE = 2;
/** Browsers refuse or blank out canvases much larger than this. */
const MAX_EXPORT_SIDE = 8192;
/** Pictures of items are drawn at this many pixels per scene unit. */
const PICTURE_SCALE = 2;
const MAX_PICTURE_SIDE = 2560;

const fetchPicture = async (url: string) => {
  await allowMediaOrigin(url);
  return fetchImageBlob(url);
};

const findPicture = async (id: string, data: CanvasItemData) => {
  if (data.kind === "site") {
    const player = getItemPlayer(data);
    if (player) {
      const url = player.thumbnail ?? data.ogImage;
      return url ? fetchPicture(url) : undefined;
    }
    const picture = getSitePicture(id, data);
    if (picture) return picture.blob;
    const shot = getSiteShot(data.url, siteShotLayout(data.siteWidth));
    if (shot) return shot.blob;
    return data.ogImage ? fetchPicture(data.ogImage) : undefined;
  }
  const url = data.kind === "video" ? data.posterUrl : data.url;
  return url ? fetchPicture(url) : undefined;
};

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

const drawCard = (
  context: OffscreenCanvasRenderingContext2D,
  data: CanvasItemData,
  width: number,
  height: number,
) => {
  const link = data.url || ("pageUrl" in data ? (data.pageUrl ?? "") : "");
  const size = Math.max(16, Math.min(width, height) / 12);
  context.fillStyle = "#2a2a2a";
  context.fillRect(0, 0, width, height);
  context.textAlign = "center";
  context.fillStyle = "#d1cfc0";
  context.font = `600 ${size}px system-ui, sans-serif`;
  context.fillText(
    data.title || hostOf(link),
    width / 2,
    height / 2,
    width * 0.9,
  );
  context.fillStyle = "#d1cfc099";
  context.font = `${size * 0.6}px system-ui, sans-serif`;
  context.fillText(
    hostOf(link),
    width / 2,
    height / 2 + size * 1.3,
    width * 0.9,
  );
};

/** The item as it looks on the canvas: filled, from the top, cropped below. */
const drawItem = async (element: ExcalidrawElement, data: CanvasItemData) => {
  const scale = Math.min(
    PICTURE_SCALE,
    MAX_PICTURE_SIDE / Math.max(element.width, element.height),
  );
  const width = Math.max(1, Math.round(element.width * scale));
  const height = Math.max(1, Math.round(element.height * scale));
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not draw the export.");

  try {
    const picture = await findPicture(element.id, data);
    if (!picture) throw new Error("No picture.");
    const bitmap = await createImageBitmap(picture);
    const isPage = data.kind === "site" && !getItemPlayer(data);
    const fit = isPage
      ? width / bitmap.width
      : Math.max(width / bitmap.width, height / bitmap.height);
    const drawnWidth = bitmap.width * fit;
    const drawnHeight = bitmap.height * fit;
    context.fillStyle = "#ffffff";
    if (data.kind === "site") context.fillRect(0, 0, width, height);
    context.drawImage(
      bitmap,
      (width - drawnWidth) / 2,
      isPage ? 0 : (height - drawnHeight) / 2,
      drawnWidth,
      drawnHeight,
    );
    bitmap.close();
  } catch {
    drawCard(context, data, width, height);
  }
  return canvas.convertToBlob({ type: "image/png" });
};

export type PngExport = {
  elements: readonly NonDeletedExcalidrawElement[];
  files: BinaryFiles;
  background: string;
  dark: boolean;
};

export const renderPng = async ({
  elements,
  files,
  background,
  dark,
}: PngExport): Promise<Blob> => {
  await loadSiteShots();
  const pictures: BinaryFiles = { ...files };
  const drawn: NonDeleted<ExcalidrawElement>[] = [];
  for (const element of elements) {
    const data = toCanvasItem(element);
    if (!data) {
      drawn.push(element);
      continue;
    }
    const fileId = `export-${element.id}` as FileId;
    pictures[fileId] = await toBinaryFile(
      fileId,
      await drawItem(element, data),
    );
    drawn.push({
      ...element,
      type: "image",
      fileId,
      status: "saved",
      scale: [1, 1],
      crop: null,
      roundness: null,
    });
  }

  const bounds = boundsOf(drawn);
  const longest = bounds ? Math.max(bounds.width, bounds.height) : 0;
  return exportToBlob({
    elements: drawn,
    files: pictures,
    mimeType: "image/png",
    exportPadding: EXPORT_PADDING,
    appState: {
      exportBackground: true,
      viewBackgroundColor: background,
      exportWithDarkMode: dark,
    },
    getDimensions: (width: number, height: number) => {
      const side = Math.max(width, height, longest, 1);
      const scale = Math.min(EXPORT_SCALE, MAX_EXPORT_SIDE / side);
      return { width: width * scale, height: height * scale, scale };
    },
  });
};
