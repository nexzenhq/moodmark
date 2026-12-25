/** Turns what `collectPageData` read into the saved design sections. */
import { googleFamiliesInPage, matchGoogleFamily } from "./font-links";
import type { RawPageData } from "./collect-page";
import { buildPalette, hexToRgb } from "./palette";
import type {
  AnalysisFont,
  AnalysisGradient,
  AnalysisTokens,
  FontRole,
  PaletteColor,
  ScaleValue,
  TypeScaleStep,
} from "./types";

const MAX_FONTS = 6;
const MAX_TYPE_STEPS = 12;
const MAX_GRADIENTS = 12;
const MAX_RADII = 8;
const MAX_SHADOWS = 6;
const MAX_SPACING = 12;

const fontRole = (tag: string): FontRole => {
  if (/^h[1-6]$/.test(tag)) return "heading";
  if (tag === "code") return "mono";
  if (tag === "ui") return "ui";
  return "body";
};

const buildFonts = (raw: RawPageData): AnalysisFont[] => {
  const googleFamilies = googleFamiliesInPage(
    raw.signals.html,
    raw.signals.css,
  );
  const totalText = raw.fonts.reduce((sum, font) => sum + font.text, 0) || 1;
  return raw.fonts
    .map((font) => ({
      family: font.family,
      stack: font.stack,
      source: font.source,
      googleFamily: matchGoogleFamily(font.family, googleFamilies),
      roles: [...new Set(font.tags.map(fontRole))],
      weights: [...font.weights].sort((a, b) => a - b),
      share: Math.round((font.text / totalText) * 1000) / 1000,
      sample: font.sample,
    }))
    .filter((font) => font.share >= 0.01 || font.roles.includes("heading"))
    .sort((a, b) => b.share - a.share)
    .slice(0, MAX_FONTS);
};

const buildTypeScale = (raw: RawPageData): TypeScaleStep[] =>
  [...raw.typeScale]
    .sort((a, b) => b.text - a.text)
    .slice(0, MAX_TYPE_STEPS)
    .sort((a, b) => b.size - a.size || b.weight - a.weight)
    .map(({ text: _text, ...step }) => step);

const buildGradients = (raw: RawPageData): AnalysisGradient[] =>
  [...raw.gradients]
    .sort((a, b) => b.area - a.area)
    .slice(0, MAX_GRADIENTS)
    .map(({ area: _area, ...gradient }) => gradient);

const topValues = (record: Record<string, number>, max: number): ScaleValue[] =>
  Object.entries(record)
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, max);

/** The grid most spacing values sit on: 8, 4, or none. */
export const guessSpacingBase = (spacing: ScaleValue[]): number | null => {
  const total = spacing.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) return null;
  const onGrid = (grid: number) =>
    spacing
      .filter(({ value }) => Number(value) % grid === 0)
      .reduce((sum, { count }) => sum + count, 0);
  const onFour = onGrid(4);
  if (onFour / total < 0.7) return null;
  return onGrid(8) / onFour >= 0.85 ? 8 : 4;
};

/** Splits on top-level commas, keeping those inside `rgba(...)`. */
const splitLayers = (value: string) => {
  const layers: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === "," && depth === 0) {
      layers.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  layers.push(value.slice(start).trim());
  return layers.filter(Boolean);
};

/** A fully transparent colour, or no offset, blur or spread at all. */
const isInvisibleLayer = (layer: string) => {
  if (/rgba\([^)]*,\s*0\)/.test(layer)) return true;
  const lengths = layer
    .replace(/(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)/gi, "")
    .match(/-?[\d.]+px/g);
  return !lengths || lengths.every((length) => Number.parseFloat(length) === 0);
};

/**
 * Drops the transparent, zero-size layers frameworks pad shadows with
 * (Tailwind's ring placeholders), then merges shadows that become the same.
 */
export const cleanShadows = (
  record: Record<string, number>,
): Record<string, number> => {
  const cleaned: Record<string, number> = {};
  for (const [value, count] of Object.entries(record)) {
    const visible = splitLayers(value)
      .filter((layer) => !isInvisibleLayer(layer))
      .join(", ");
    if (visible) cleaned[visible] = (cleaned[visible] ?? 0) + count;
  }
  return cleaned;
};

const buildTokens = (raw: RawPageData): AnalysisTokens => {
  const spacingValues = Object.entries(raw.spacing).map(([value, count]) => ({
    value,
    count,
  }));
  return {
    variables: raw.variables,
    radii: topValues(raw.radii, MAX_RADII).sort(
      (a, b) => Number.parseFloat(a.value) - Number.parseFloat(b.value),
    ),
    shadows: topValues(cleanShadows(raw.shadows), MAX_SHADOWS),
    spacing: topValues(raw.spacing, MAX_SPACING).map(({ value, count }) => ({
      value: `${value}px`,
      count,
    })),
    spacingBase: guessSpacingBase(spacingValues),
  };
};

export type DesignSections = {
  palette: PaletteColor[];
  fonts: AnalysisFont[];
  typeScale: TypeScaleStep[];
  gradients: AnalysisGradient[];
  tokens: AnalysisTokens;
};

export const buildDesign = (raw: RawPageData): DesignSections => ({
  palette: buildPalette(raw.colors, {
    themeColor: raw.themeColor,
    brandVariables: raw.brandColors.map(hexToRgb),
  }),
  fonts: buildFonts(raw),
  typeScale: buildTypeScale(raw),
  gradients: buildGradients(raw),
  tokens: buildTokens(raw),
});
