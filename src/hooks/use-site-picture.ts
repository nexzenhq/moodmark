import { useSyncExternalStore } from "react";
import {
  getSitePicture,
  subscribeSitePictures,
} from "@/lib/canvas/site-pictures";
import type { CanvasSiteData } from "@/types/canvas";

/** How a site on the canvas last looked, if it was ever captured. */
export const useSitePicture = (elementId: string, data: CanvasSiteData) =>
  useSyncExternalStore(subscribeSitePictures, () =>
    getSitePicture(elementId, data),
  );
