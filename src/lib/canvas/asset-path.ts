/**
 * Excalidraw fetches its fonts from here instead of a CDN. Must be imported
 * before Excalidraw, which reads it when it registers its fonts.
 */
declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string | string[];
  }
}

window.EXCALIDRAW_ASSET_PATH = new URL("/excalidraw/", location.href).href;

export {};
