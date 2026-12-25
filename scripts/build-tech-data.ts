/**
 * Builds the stack-detection data from enthec/webappanalyzer (GPL-3.0, the
 * open fork of Wappalyzer's dataset), pinned to one commit.
 *
 * Writes two files to public/analysis/:
 * - tech-patterns.json: only the signals an extension can check cheaply.
 * - tech-meta.json: what the hover card shows, plus category names.
 *
 * Run with `bun run tech-data`. Bump TECH_DATA_SHA in
 * `src/lib/analysis/tech-source.ts` to update the data; the icons load from
 * the same commit.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TECH_DATA_SHA as UPSTREAM_SHA } from "../src/lib/analysis/tech-source";

const RAW_BASE = `https://raw.githubusercontent.com/enthec/webappanalyzer/${UPSTREAM_SHA}/src`;
const SHARDS = ["_", ..."abcdefghijklmnopqrstuvwxyz".split("")];
const OUT_DIR = fileURLToPath(new URL("../public/analysis/", import.meta.url));

/** Signals we evaluate. dns, certIssuer, robots, probe, xhr, text and scripts need extra requests or are too costly. */
const PATTERN_KEYS = [
  "js",
  "dom",
  "meta",
  "scriptSrc",
  "html",
  "css",
  "url",
  "headers",
  "cookies",
] as const;
const RELATION_KEYS = [
  "implies",
  "requires",
  "requiresCategory",
  "excludes",
] as const;
const META_KEYS = ["cats", "description", "icon", "website"] as const;

type UpstreamTech = Record<string, unknown>;

const fetchJson = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${RAW_BASE}/${path}`);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return (await response.json()) as T;
};

const pick = (source: UpstreamTech, keys: readonly string[]) => {
  const picked: UpstreamTech = {};
  for (const key of keys) {
    if (source[key] !== undefined) picked[key] = source[key];
  }
  return picked;
};

const main = async () => {
  const shards = await Promise.all(
    SHARDS.map((shard) =>
      fetchJson<Record<string, UpstreamTech>>(`technologies/${shard}.json`),
    ),
  );
  const technologies: Record<string, UpstreamTech> = Object.assign(
    {},
    ...shards,
  );
  const categories =
    await fetchJson<Record<string, { name: string; priority: number }>>(
      "categories.json",
    );

  const patterns: Record<string, UpstreamTech> = {};
  const meta: Record<string, UpstreamTech> = {};
  for (const [name, tech] of Object.entries(technologies)) {
    const techPatterns = pick(tech, [...PATTERN_KEYS, ...RELATION_KEYS]);
    // Kept even without patterns of its own: another tech may imply it.
    if (Object.keys(techPatterns).length > 0) patterns[name] = techPatterns;
    meta[name] = pick(tech, META_KEYS);
  }

  const categoryNames = Object.fromEntries(
    Object.entries(categories).map(([id, { name, priority }]) => [
      id,
      { name, priority },
    ]),
  );

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(
    join(OUT_DIR, "tech-patterns.json"),
    JSON.stringify(patterns),
  );
  await writeFile(
    join(OUT_DIR, "tech-meta.json"),
    JSON.stringify({ categories: categoryNames, technologies: meta }),
  );
  console.log(
    `Wrote ${Object.keys(patterns).length} pattern sets and ${Object.keys(meta).length} techs from ${UPSTREAM_SHA}.`,
  );
};

await main();
