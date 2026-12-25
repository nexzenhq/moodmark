/**
 * Turns the raw colours a page paints into a palette: merges near-identical
 * colours in OKLab, then picks out the background, surfaces, text, border
 * and brand colours.
 */
import type { RawColor, Rgb } from "./collect-page";
import type { ColorRole, PaletteColor } from "./types";

export type Oklab = [number, number, number];

const toLinear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

/** sRGB (0-255) to OKLab, per Björn Ottosson's reference. */
export const rgbToOklab = ([red, green, blue]: Rgb): Oklab => {
  const r = toLinear(red);
  const g = toLinear(green);
  const b = toLinear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

/** OKLab to OKLCH, with the hue in degrees (0 for greys). */
export const oklabToOklch = ([l, a, b]: Oklab): [number, number, number] => {
  const chroma = Math.hypot(a, b);
  const hue = chroma < 1e-4 ? 0 : (Math.atan2(b, a) * 180) / Math.PI;
  return [l, chroma, hue < 0 ? hue + 360 : hue];
};

/** Perceptual (Euclidean OKLab) distance; ~0.02 is a just-noticeable change. */
export const oklabDistance = (first: Oklab, second: Oklab) =>
  Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);

export const rgbToHex = ([r, g, b]: Rgb) =>
  "#" + [r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("");

/**
 * Colours closer than this merge into one swatch: rounding noise merges,
 * while an off-white surface (#fafafa) stays apart from white.
 */
const MERGE_DISTANCE = 0.012;
/** Colours with less chroma than this are neutrals, never brand colours. */
const NEUTRAL_CHROMA = 0.05;
const MAX_COLORS = 16;
const MAX_BRAND = 3;

type Cluster = RawColor & { lab: Oklab; weight: number };

const USAGE_KEYS = [
  "background",
  "text",
  "border",
  "graphic",
  "accent",
] as const;

export type PaletteHints = {
  /** `<meta name="theme-color">`, as a hex colour. */
  themeColor: string;
  /** Colours from custom properties named like brand, primary or accent. */
  brandVariables: Rgb[];
};

export const buildPalette = (
  raw: RawColor[],
  hints: PaletteHints,
): PaletteColor[] => {
  const totals = Object.fromEntries(
    USAGE_KEYS.map((key) => [
      key,
      raw.reduce((sum, color) => sum + color[key], 0) || 1,
    ]),
  ) as Record<(typeof USAGE_KEYS)[number], number>;

  // Each usage counts as a share of its own total, so text (characters) and
  // backgrounds (px²) are comparable.
  const weightOf = (color: RawColor) =>
    0.5 * (color.background / totals.background) +
    0.3 * (color.text / totals.text) +
    0.1 * (color.border / totals.border) +
    0.1 * (color.graphic / totals.graphic);

  const clusters: Cluster[] = [];
  for (const color of [...raw].sort((a, b) => weightOf(b) - weightOf(a))) {
    const lab = rgbToOklab(color.rgb);
    const near = clusters.find(
      (cluster) => oklabDistance(cluster.lab, lab) < MERGE_DISTANCE,
    );
    if (!near) {
      clusters.push({ ...color, lab, weight: weightOf(color) });
      continue;
    }
    // The heaviest colour names the cluster; the others add their usage.
    for (const key of USAGE_KEYS) near[key] += color[key];
    near.weight += weightOf(color);
  }
  if (clusters.length === 0) return [];

  const roles = new Map<Cluster, Set<ColorRole>>(
    clusters.map((cluster) => [cluster, new Set()]),
  );
  const byUsage = (key: (typeof USAGE_KEYS)[number]) =>
    [...clusters].sort((a, b) => b[key] - a[key]);

  const addRole = (cluster: Cluster | undefined, role: ColorRole) => {
    if (cluster) roles.get(cluster)?.add(role);
  };
  const [background] = byUsage("background");
  addRole(background, "background");
  for (const cluster of byUsage("background").slice(1, 4)) {
    const chroma = oklabToOklch(cluster.lab)[1];
    if (
      cluster.background / totals.background >= 0.04 &&
      chroma < NEUTRAL_CHROMA
    ) {
      addRole(cluster, "surface");
    }
  }
  const [text] = byUsage("text");
  if (text && text.text > 0) addRole(text, "text");
  const [border] = byUsage("border");
  if (border && border.border / totals.border >= 0.15)
    addRole(border, "border");

  const themeLab = hints.themeColor
    ? rgbToOklab(hexToRgb(hints.themeColor))
    : null;
  const brandLabs = hints.brandVariables.map(rgbToOklab);
  const brandScore = (cluster: Cluster) => {
    const [lightness, chroma] = oklabToOklch(cluster.lab);
    if (chroma < NEUTRAL_CHROMA || lightness < 0.15 || lightness > 0.97)
      return 0;
    let score =
      3 * (cluster.accent / totals.accent) +
      1.5 * (cluster.graphic / totals.graphic) +
      cluster.background / totals.background +
      0.5 * (cluster.text / totals.text);
    if (themeLab && oklabDistance(themeLab, cluster.lab) < 0.06) score += 0.5;
    if (brandLabs.some((lab) => oklabDistance(lab, cluster.lab) < 0.06))
      score += 0.5;
    return score * (0.5 + chroma * 4);
  };
  const brand = clusters
    .map((cluster) => ({ cluster, score: brandScore(cluster) }))
    .filter(({ score }) => score > 0.02)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_BRAND);
  for (const { cluster } of brand) addRole(cluster, "brand");

  const totalWeight =
    clusters.reduce((sum, cluster) => sum + cluster.weight, 0) || 1;
  const brandOrder = new Map(
    brand.map(({ cluster }, index) => [cluster, index]),
  );

  return clusters
    .map((cluster) => ({
      cluster,
      color: {
        hex: rgbToHex(cluster.rgb),
        oklch: oklabToOklch(cluster.lab).map(
          (value, index) =>
            Math.round(value * (index === 2 ? 10 : 1000)) /
            (index === 2 ? 10 : 1000),
        ) as [number, number, number],
        share: Math.round((cluster.weight / totalWeight) * 1000) / 1000,
        roles: [...(roles.get(cluster) ?? [])],
      } satisfies PaletteColor,
    }))
    .filter(({ color }) => color.roles.length > 0 || color.share >= 0.003)
    .sort(
      (a, b) =>
        (brandOrder.get(a.cluster) ?? MAX_BRAND) -
          (brandOrder.get(b.cluster) ?? MAX_BRAND) ||
        b.color.share - a.color.share,
    )
    .slice(0, MAX_COLORS)
    .map(({ color }) => color);
};

export const hexToRgb = (hex: string): Rgb => {
  const value = hex.replace("#", "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((char) => char + char)
          .join("")
      : value.slice(0, 6);
  const number = Number.parseInt(full, 16) || 0;
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
};
