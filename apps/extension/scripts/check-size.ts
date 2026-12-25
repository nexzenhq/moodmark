import { Glob } from "bun";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Fails when a built entry grows past its budget. Run after `bun run build`.
 * Pages count every script their HTML loads up front, so a shared chunk that
 * grows shows up on each page that pulls it in. Lazy chunks (the canvas and
 * Excalidraw) only count toward the total.
 */

const OUT_DIR = ".output/chrome-mv3";
const KIB = 1024;

type Budget = { label: string; maxKiB: number; files: () => string[] };

const SCRIPT_REF = /(?:src|href)="\/([^"]+\.js)"/g;

/** Scripts an HTML page loads up front: its entry and its modulepreloads. */
const pageScripts = (html: string) => () => [
  ...new Set(
    [...readFileSync(join(OUT_DIR, html), "utf8").matchAll(SCRIPT_REF)].flatMap(
      ([, file]) => (file ? [file] : []),
    ),
  ),
];

const matching = (pattern: string) => () => [
  ...new Glob(pattern).scanSync(OUT_DIR),
];

const BUDGETS: Budget[] = [
  { label: "popup page", maxKiB: 420, files: pageScripts("popup.html") },
  {
    label: "moodmarks page",
    maxKiB: 1000,
    files: pageScripts("moodmarks.html"),
  },
  {
    label: "save-media page",
    maxKiB: 640,
    files: pageScripts("save-media.html"),
  },
  { label: "options page", maxKiB: 20, files: pageScripts("options.html") },
  { label: "background.js", maxKiB: 60, files: matching("background.js") },
  {
    label: "preview-frame.js",
    maxKiB: 10,
    files: matching("content-scripts/preview-frame.js"),
  },
  { label: "all JS", maxKiB: 4500, files: matching("**/*.js") },
];

const sizeKiB = (files: string[]) =>
  files.reduce((sum, file) => sum + statSync(join(OUT_DIR, file)).size, 0) /
  KIB;

let failed = false;

for (const { label, maxKiB, files } of BUDGETS) {
  let found: string[];
  try {
    found = files();
  } catch {
    found = [];
  }
  if (found.length === 0) {
    console.error(
      `FAIL  ${label.padEnd(16)} missing (run bun run build first)`,
    );
    failed = true;
    continue;
  }

  const kib = sizeKiB(found);
  const over = kib > maxKiB;
  if (over) failed = true;
  console.log(
    `${over ? "OVER" : "OK  "}  ${label.padEnd(16)} ${kib.toFixed(1).padStart(7)} KiB / ${maxKiB} KiB`,
  );
}

if (failed) process.exit(1);
