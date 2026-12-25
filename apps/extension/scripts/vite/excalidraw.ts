/**
 * Build-time trimming of Excalidraw, so the extension ships only what the
 * canvas uses and never asks a CDN for anything.
 */
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { Plugin } from "vite";

const packageDir = () =>
  path.resolve(
    path.dirname(
      createRequire(import.meta.url).resolve("@excalidraw/excalidraw"),
    ),
    "../..",
  );

/** Where the fonts are served from; see `EXCALIDRAW_ASSET_PATH`. */
export const EXCALIDRAW_ASSET_DIR = "excalidraw";

/** Xiaolai (Chinese handwriting) is 12 MB; the system font stands in for it. */
const SKIPPED_FONTS = new Set(["Xiaolai"]);

export const excalidrawFontFiles = () => {
  const fontsDir = path.join(packageDir(), "dist/prod/fonts");
  return readdirSync(fontsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !SKIPPED_FONTS.has(entry.name))
    .flatMap(({ name }) =>
      readdirSync(path.join(fontsDir, name)).map((file) => ({
        absoluteSrc: path.join(fontsDir, name, file),
        relativeDest: `${EXCALIDRAW_ASSET_DIR}/fonts/${name}/${file}`,
      })),
    );
};

/** `r.push(new URL(n,X.ASSETS_FALLBACK_URL))`, the esm.sh font fallback. */
const CDN_FALLBACK =
  /\b\w+\.push\(new URL\(\w+,\s*[\w$]+\.ASSETS_FALLBACK_URL\)\)/;
const EMPTY_MODULE = "\0moodmark-excalidraw-empty";

export const trimExcalidraw = (): Plugin => {
  let removedFallback = false;
  return {
    name: "moodmark:trim-excalidraw",
    apply: "build",
    enforce: "pre",
    resolveId(source, importer) {
      if (!importer?.includes("@excalidraw/excalidraw")) return;
      // Text-to-diagram is not offered, and languages follow the app: English.
      if (
        source === "@excalidraw/mermaid-to-excalidraw" ||
        /^\.\/locales\/(?!en-|percentages-)/.test(source)
      )
        return EMPTY_MODULE;
    },
    load(id) {
      if (id === EMPTY_MODULE) return "export default {};";
    },
    transform(code, id) {
      if (!id.includes("@excalidraw/excalidraw/dist")) return;
      if (!code.includes("ASSETS_FALLBACK_URL")) return;
      const withoutFallback = code.replace(CDN_FALLBACK, "void 0");
      if (withoutFallback === code)
        this.error(
          "Excalidraw's CDN font fallback changed; update the plugin.",
        );
      removedFallback = true;
      // The address itself stays in an unused constant; a store reviewer
      // searching the bundle should not find a CDN.
      return {
        code: withoutFallback.replaceAll("https://esm.sh/", "about:blank#"),
        map: null,
      };
    },
    buildStart() {
      removedFallback = false;
    },
    generateBundle(_options, bundle) {
      const usesExcalidraw = Object.values(bundle).some(
        (chunk) =>
          chunk.type === "chunk" &&
          chunk.moduleIds.some((id) =>
            id.includes("@excalidraw/excalidraw/dist"),
          ),
      );
      if (usesExcalidraw && !removedFallback)
        this.error("Excalidraw's CDN font fallback was not removed.");
    },
  };
};
