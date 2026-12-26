/// <reference types="bun" />
/**
 * Rasterizes public/favicon.svg (the ghost, on transparency) into the
 * favicon and PWA set in public/favicons/.
 *
 * - favicon.ico 16/32/48 and PNG 16/32/48: tabs and Google Search, which
 *   wants a square raster and no SVG
 * - android-chrome 192/512: the ghost on transparency
 * - apple-touch-icon 180: the ghost on a solid square, since iOS rounds the
 *   corners itself and shows black through transparency
 * - 512 maskable: the ghost inside Android's safe zone (the inner 80%) on a
 *   solid square
 *
 * Usage: bun run --filter @moodmark/web generate:icons
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const PUBLIC_DIR = join(import.meta.dirname, "..", "public");
const FAVICONS_DIR = join(PUBLIC_DIR, "favicons");
const SOURCE_SVG = join(PUBLIC_DIR, "favicon.svg");

const SVG_VIEWBOX = 72;
// The page background, so installed icons match the site.
const BACKGROUND = "#191919";
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

// `scale` is the ghost's share of the icon; set, it sits on BACKGROUND.
type PngTarget = { file: string; size: number; scale?: number };

const PNG_TARGETS: PngTarget[] = [
  { file: "favicon-16x16.png", size: 16 },
  { file: "favicon-32x32.png", size: 32 },
  { file: "favicon-48x48.png", size: 48 },
  { file: "apple-touch-icon.png", size: 180, scale: 0.7 },
  { file: "android-chrome-192x192.png", size: 192 },
  { file: "android-chrome-512x512.png", size: 512 },
  { file: "android-chrome-512x512-maskable.png", size: 512, scale: 0.6 },
];

const ICO_SIZES = [16, 32, 48];

const renderGhost = (svg: string, size: number) =>
  sharp(Buffer.from(svg), { density: (72 * size) / SVG_VIEWBOX })
    .resize(size, size, { fit: "contain", background: TRANSPARENT })
    .png({ compressionLevel: 9 })
    .toBuffer();

const renderPng = async (svg: string, { size, scale }: PngTarget) => {
  if (!scale) return renderGhost(svg, size);
  const inner = Math.round(size * scale);
  const offset = Math.round((size - inner) / 2);
  return sharp({
    create: { width: size, height: size, channels: 4, background: BACKGROUND },
  })
    .composite([
      { input: await renderGhost(svg, inner), top: offset, left: offset },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
};

/** PNG-in-ICO container (Vista+), one layer per PNG. */
const encodeIco = (images: { size: number; png: Buffer }[]) => {
  const headerSize = 6;
  const entrySize = 16;
  const total = images.reduce(
    (sum, image) => sum + image.png.length,
    headerSize + entrySize * images.length,
  );
  const out = Buffer.alloc(total);
  out.writeUInt16LE(0, 0);
  out.writeUInt16LE(1, 2);
  out.writeUInt16LE(images.length, 4);

  let offset = headerSize + entrySize * images.length;
  images.forEach(({ size, png }, i) => {
    const entry = headerSize + i * entrySize;
    out[entry] = size >= 256 ? 0 : size;
    out[entry + 1] = size >= 256 ? 0 : size;
    out.writeUInt16LE(1, entry + 4);
    out.writeUInt16LE(32, entry + 6);
    out.writeUInt32LE(png.length, entry + 8);
    out.writeUInt32LE(offset, entry + 12);
    png.copy(out, offset);
    offset += png.length;
  });
  return out;
};

const formatBytes = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

const source = Bun.file(SOURCE_SVG);
if (!(await source.exists()))
  throw new Error(`Missing source SVG at ${SOURCE_SVG}`);
const svg = await source.text();
await mkdir(FAVICONS_DIR, { recursive: true });

for (const target of PNG_TARGETS) {
  const png = await renderPng(svg, target);
  await Bun.write(join(FAVICONS_DIR, target.file), png);
  console.log(`  ${target.file.padEnd(40)} ${formatBytes(png.length)}`);
}

const ico = encodeIco(
  await Promise.all(
    ICO_SIZES.map(async (size) => ({
      size,
      png: await renderGhost(svg, size),
    })),
  ),
);
await Bun.write(join(FAVICONS_DIR, "favicon.ico"), ico);
console.log(`  ${"favicon.ico".padEnd(40)} ${formatBytes(ico.length)}`);
