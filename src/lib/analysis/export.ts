/** Turns an analysis into copyable CSS variables, a Tailwind v4 theme, or JSON. */
import type { DesignAnalysis, FontRole, PaletteColor } from "./types";

export type ExportFormat = "css" | "tailwind" | "json";

export const EXPORT_FORMATS: { value: ExportFormat; label: string }[] = [
  { value: "css", label: "CSS variables" },
  { value: "tailwind", label: "Tailwind @theme" },
  { value: "json", label: "JSON" },
];

const RADIUS_NAMES = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"];
const SHADOW_NAMES = ["sm", "md", "lg", "xl", "2xl", "3xl"];

/** Names each colour by its main role (brand, brand-2…); the rest are numbered. */
const colorEntries = (palette: PaletteColor[]): [string, string][] => {
  const counts = new Map<string, number>();
  return palette.map((color): [string, string] => {
    const base = color.roles.includes("brand")
      ? "brand"
      : (color.roles[0] ?? "palette");
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    const name = count === 1 && base !== "palette" ? base : `${base}-${count}`;
    return [`--color-${name}`, color.hex];
  });
};

const FONT_VARIABLE: Record<FontRole, string> = {
  heading: "--font-heading",
  body: "--font-body",
  mono: "--font-mono",
  ui: "--font-ui",
};

const fontEntries = (analysis: DesignAnalysis): [string, string][] => {
  const entries = new Map<string, string>();
  // The heading font is the one the biggest headings use, not the most used
  // font that appears in any heading.
  const topHeading = analysis.typeScale.find((step) =>
    /^h[1-6]$/.test(step.tag),
  );
  const headingFont = analysis.fonts.find(
    (font) => font.family === topHeading?.family,
  );
  if (headingFont) entries.set(FONT_VARIABLE.heading, headingFont.stack);
  for (const font of analysis.fonts) {
    for (const role of font.roles) {
      const name = FONT_VARIABLE[role];
      if (!entries.has(name)) entries.set(name, font.stack);
    }
  }
  return [...entries];
};

const themeEntries = (analysis: DesignAnalysis): [string, string][] => {
  const { tokens } = analysis;
  return [
    ...colorEntries(analysis.palette),
    ...fontEntries(analysis),
    ...tokens.radii
      .slice(0, RADIUS_NAMES.length)
      .map(({ value }, index): [string, string] => [
        `--radius-${RADIUS_NAMES[index]}`,
        value,
      ]),
    ...tokens.shadows
      .slice(0, SHADOW_NAMES.length)
      .map(({ value }, index): [string, string] => [
        `--shadow-${SHADOW_NAMES[index]}`,
        value,
      ]),
    ...(tokens.spacingBase
      ? [["--spacing", `${tokens.spacingBase / 16}rem`] as [string, string]]
      : []),
  ];
};

const block = (selector: string, header: string, entries: [string, string][]) =>
  [
    `/* ${header} */`,
    `${selector} {`,
    ...entries.map(([name, value]) => `\t${name}: ${value};`),
    "}",
    "",
  ].join("\n");

export const exportAnalysis = (
  analysis: DesignAnalysis,
  format: ExportFormat,
): string => {
  if (format === "json") return JSON.stringify(analysis, null, 2);
  const header = `Moodmark design analysis of ${analysis.pageUrl}`;
  const entries = themeEntries(analysis);
  return format === "tailwind"
    ? block("@theme", header, entries)
    : block(":root", header, entries);
};
