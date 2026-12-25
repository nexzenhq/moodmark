import type { CanvasActionName } from "@/lib/canvas/bridge";
import type { CanvasItemData, CanvasSiteData } from "@/types/canvas";

/** Excalidraw's tools the nav offers. */
export const CANVAS_TOOLS = [
  "selection",
  "hand",
  "rectangle",
  "diamond",
  "ellipse",
  "arrow",
  "line",
  "freedraw",
  "text",
  "eraser",
  "frame",
] as const;
export type CanvasTool = (typeof CANVAS_TOOLS)[number];

export type CanvasSelection = {
  ids: string[];
  /** Types of the selected elements, text inside shapes included. */
  types: string[];
  /** The selected elements form a group. */
  grouped: boolean;
  locked: boolean;
  /** Set when one site, video or linked image is selected. */
  item?: CanvasItemData;
  /** Set when one image with its own bytes is selected. */
  imageFileId?: string;
};

/** Styles of the selection, or of what the active tool will draw. */
export type CanvasStyle = {
  /** Element types the styles apply to. */
  types: string[];
  strokeColor: string;
  backgroundColor: string;
  fillStyle: string;
  strokeWidth: number;
  strokeStyle: string;
  roughness: number;
  round: boolean;
  opacity: number;
  fontFamily: number;
  fontSize: number;
  textAlign: string;
  arrowType: "sharp" | "round" | "elbow";
  startArrowhead: string | null;
  endArrowhead: string | null;
};

/** What the nav, context bar and tray can ask of the open board. */
export type CanvasController = {
  boardId: string;
  focus: () => void;
  setTool: (tool: CanvasTool) => void;
  toggleToolLock: () => void;
  run: (name: CanvasActionName, value?: unknown) => void;
  zoomBy: (factor: number) => void;
  resetZoom: () => void;
  zoomToFit: () => void;
  toggleGrid: () => void;
  openHelp: () => void;
  /** Adds items in the middle of the view, or around a client point. */
  addItems: (
    kind: "site" | "media",
    ids: readonly string[],
    point?: { clientX: number; clientY: number },
  ) => Promise<void>;
  /** Fills a new board with sites and media, laid out together. */
  fill: (
    siteIds: readonly string[],
    mediaIds: readonly string[],
  ) => Promise<void>;
  addImages: (
    blobs: readonly Blob[],
    point?: { clientX: number; clientY: number },
  ) => Promise<void>;
  /** Puts pasted addresses where the pointer is. */
  addLinks: (urls: readonly string[]) => Promise<void>;
  /** Adds an image dragged from a web page. */
  addImageUrl: (
    url: string,
    point: { clientX: number; clientY: number },
  ) => Promise<void>;
  updateSite: (
    id: string,
    change: Partial<Pick<CanvasSiteData, "mode" | "siteWidth">>,
  ) => void;
  /** Loads a site again, past the browser's cache. */
  reloadSite: (id: string) => void;
  interact: (id: string) => void;
  /** Interacts, and plays or pauses a YouTube video. */
  activate: (id: string) => void;
  stopInteracting: () => void;
  organize: () => void;
  saveImageToMedia: (fileId: string) => Promise<void>;
  exportPng: () => Promise<void>;
  copyPng: () => Promise<void>;
  flush: () => Promise<void>;
};
