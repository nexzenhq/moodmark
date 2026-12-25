import { atom } from "nanostores";
import {
  getEditPanelWidthPreference,
  getEditPreviewViewportPreference,
  setEditPanelWidthPreference,
  setEditPreviewViewportPreference,
} from "@/lib/preferences";

/** Desktop fills the preview; the others show the site at a fixed size. */
export const PREVIEW_DEVICES = [
  "desktop",
  "tablet",
  "mobile",
  "custom",
] as const;
export type PreviewDevice = (typeof PREVIEW_DEVICES)[number];

export type PreviewDimensions = { width: number; height: number };

export type PreviewViewport = {
  device: PreviewDevice;
  /** Kept while another device is picked, so Custom reopens with it. */
  custom: PreviewDimensions;
};

export const PREVIEW_DEVICE_SIZES = {
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
} satisfies Record<"tablet" | "mobile", PreviewDimensions>;

export const CUSTOM_DIMENSION_LIMITS = { min: 240, max: 3840 } as const;

const DEFAULT_PREVIEW_VIEWPORT: PreviewViewport = {
  device: "desktop",
  custom: { width: 1440, height: 900 },
};

const isPreviewDevice = (value: unknown): value is PreviewDevice =>
  PREVIEW_DEVICES.includes(value as PreviewDevice);

export const clampCustomDimension = (value: number) =>
  Math.round(
    Math.min(
      CUSTOM_DIMENSION_LIMITS.max,
      Math.max(CUSTOM_DIMENSION_LIMITS.min, value),
    ),
  );

const readDimension = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? clampCustomDimension(value)
    : fallback;

const readCustomDimensions = (value: unknown): PreviewDimensions => {
  const fallback = DEFAULT_PREVIEW_VIEWPORT.custom;
  if (typeof value !== "object" || value === null) return fallback;
  const { width, height } = value as Record<string, unknown>;
  return {
    width: readDimension(width, fallback.width),
    height: readDimension(height, fallback.height),
  };
};

export const $editPreviewViewport = atom<PreviewViewport>(
  DEFAULT_PREVIEW_VIEWPORT,
);

/** The site's size when Desktop is picked: it fills the preview, so it follows the window. */
export const $previewDesktopSize = atom<PreviewDimensions | null>(null);

/** A size as the preview shows it, e.g. "1280x969". */
export const formatPixelSize = ({ width, height }: PreviewDimensions) =>
  `${Math.round(width)}x${Math.round(height)}`;

/** While the preview's corner is dragged: the size it is at, shown as the active button. */
export const $previewResizeDevice = atom<PreviewDevice | null>(null);

// The choice persists between edits. A pick made before the saved one
// loads wins over it; every change after that is saved.
let viewportLoaded = false;

void getEditPreviewViewportPreference()
  .then((saved) => {
    if (viewportLoaded || !saved) return;
    $editPreviewViewport.set({
      device: isPreviewDevice(saved.device)
        ? saved.device
        : DEFAULT_PREVIEW_VIEWPORT.device,
      custom: readCustomDimensions(saved.custom),
    });
  })
  .catch((cause) => console.error("Could not load the preview size.", cause))
  .finally(() => {
    viewportLoaded = true;
  });

$editPreviewViewport.listen((viewport) => {
  viewportLoaded = true;
  void setEditPreviewViewportPreference(viewport).catch((cause) =>
    console.error("Could not save the preview size.", cause),
  );
});

export const setPreviewDevice = (device: Exclude<PreviewDevice, "custom">) => {
  $editPreviewViewport.set({ ...$editPreviewViewport.get(), device });
};

export const setCustomPreviewSize = (custom: PreviewDimensions) => {
  $editPreviewViewport.set({
    device: "custom",
    custom: {
      width: clampCustomDimension(custom.width),
      height: clampCustomDimension(custom.height),
    },
  });
};

/** The size the site is laid out at, or null when it fills the preview. */
export const getPreviewDimensions = ({
  device,
  custom,
}: PreviewViewport): PreviewDimensions | null => {
  if (device === "desktop") return null;
  if (device === "custom") return custom;
  return PREVIEW_DEVICE_SIZES[device];
};

/** The edit view's side panel width in px; the preview takes the rest. */
export const EDIT_PANEL_WIDTH = { default: 448, min: 200, max: 960 } as const;

export const clampEditPanelWidth = (width: number) =>
  Math.round(
    Math.min(EDIT_PANEL_WIDTH.max, Math.max(EDIT_PANEL_WIDTH.min, width)),
  );

export const $editPanelWidth = atom<number>(EDIT_PANEL_WIDTH.default);

// Like the preview size: a drag before the saved width loads wins over it.
let panelWidthLoaded = false;

void getEditPanelWidthPreference()
  .then((saved) => {
    if (panelWidthLoaded || typeof saved !== "number") return;
    if (!Number.isFinite(saved)) return;
    $editPanelWidth.set(clampEditPanelWidth(saved));
  })
  .catch((cause) => console.error("Could not load the panel width.", cause))
  .finally(() => {
    panelWidthLoaded = true;
  });

$editPanelWidth.listen((width) => {
  panelWidthLoaded = true;
  void setEditPanelWidthPreference(width).catch((cause) =>
    console.error("Could not save the panel width.", cause),
  );
});

export const setEditPanelWidth = (width: number) => {
  $editPanelWidth.set(clampEditPanelWidth(width));
};
