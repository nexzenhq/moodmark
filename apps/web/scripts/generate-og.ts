// Photographs the landing page hero into public/ogImage.webp at 2x.
// Usage: bun run --filter @moodmark/web generate:og [--base http://localhost:4322]
// Start `bun run dev:web --background` first.
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import sharp from "sharp";

const { values } = parseArgs({
  args: Bun.argv.slice(2),
  options: { base: { type: "string", default: "http://localhost:4321" } },
});

// Keeps the headline and the Board, and drops what only makes sense on the page.
const OG_STYLES = `
  astro-dev-toolbar, nav { display: none !important; }
  html { scrollbar-gutter: auto !important; }
  body { overflow: hidden; }
  /* At 1200px the headline column is too narrow, so each sentence holds its own line. */
  h1 { white-space: nowrap; }
`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 2,
  // The sky holds still instead of mid-animation.
  reducedMotion: "reduce",
});
await page.goto(values.base, { waitUntil: "networkidle" });
await page.addStyleTag({ content: OG_STYLES });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
const png = await page.screenshot();
await browser.close();

const out = join(import.meta.dirname, "../public/ogImage.webp");
const { width, height, size } = await sharp(png)
  .webp({ quality: 90 })
  .toFile(out);
console.log(
  `Wrote public/ogImage.webp (${width}x${height}, ${Math.round(size / 1024)} KB)`,
);
