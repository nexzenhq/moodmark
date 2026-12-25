/** Where an analysis ran. */
export type AnalysisSource = "tab" | "preview" | "background-tab";

export type ColorRole = "brand" | "background" | "surface" | "text" | "border";

export type PaletteColor = {
  hex: string;
  /** OKLCH: lightness 0-1, chroma, hue in degrees. */
  oklch: [number, number, number];
  /** Share of the page's colour weight, 0-1. */
  share: number;
  roles: ColorRole[];
};

export type FontRole = "heading" | "body" | "mono" | "ui";

export type AnalysisFont = {
  /** The family that actually renders. */
  family: string;
  /** The declared font-family stack. */
  stack: string;
  /** A loaded web font, or a font from the visitor's system. */
  source: "webfont" | "system";
  /** Its Google Fonts name, when the page loads it from Google Fonts. */
  googleFamily?: string;
  roles: FontRole[];
  weights: number[];
  /** Share of the page's text, 0-1. */
  share: number;
  sample: string;
};

export type TypeScaleStep = {
  /** px */
  size: number;
  weight: number;
  lineHeight: string;
  letterSpacing: string;
  family: string;
  tag: string;
  sample: string;
};

export type AnalysisGradient = {
  css: string;
  kind: "linear" | "radial" | "conic";
  colors: string[];
};

export type TokenKind =
  | "color"
  | "length"
  | "shadow"
  | "font"
  | "motion"
  | "other";

export type CssVariable = { name: string; value: string; kind: TokenKind };

export type ScaleValue = { value: string; count: number };

export type AnalysisTokens = {
  variables: CssVariable[];
  radii: ScaleValue[];
  shadows: ScaleValue[];
  /** px values, most used first. */
  spacing: ScaleValue[];
  /** The grid the spacing follows (4 or 8), if any. */
  spacingBase: number | null;
};

export type DetectedTech = {
  name: string;
  version: string;
  /** 0-100 */
  confidence: number;
  categories: string[];
  description: string;
  website: string;
  icon: string;
  /** Why it was detected, e.g. "meta generator". */
  evidence: string[];
};

export type DesignAnalysis = {
  version: 1;
  bookmarkId: string;
  /** The bookmark's URL when it was analysed. */
  url: string;
  /** The page that was read, after redirects. */
  pageUrl: string;
  analyzedAt: number;
  source: AnalysisSource;
  palette: PaletteColor[];
  fonts: AnalysisFont[];
  typeScale: TypeScaleStep[];
  gradients: AnalysisGradient[];
  tokens: AnalysisTokens;
  stack: DetectedTech[];
};
