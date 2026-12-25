/**
 * Builds public/analysis/google-fonts.json: every Google Fonts family name,
 * so the Typography section can link self-hosted Google fonts (next/font,
 * Fontsource) to their specimen page too.
 *
 * Run with `bun run font-data`.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCE = "https://fonts.google.com/metadata/fonts";
const OUT = fileURLToPath(
  new URL("../public/analysis/google-fonts.json", import.meta.url),
);

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);
const { familyMetadataList } = (await response.json()) as {
  familyMetadataList: { family: string }[];
};
const families = [
  ...new Set(familyMetadataList.map(({ family }) => family)),
].sort((a, b) => a.localeCompare(b));
await writeFile(OUT, JSON.stringify(families));
console.log(`Wrote ${families.length} families to ${OUT}`);
process.exit(0);
