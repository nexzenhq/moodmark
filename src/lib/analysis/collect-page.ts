/**
 * Reads a page's design and its stack signals. The background injects it
 * with `scripting.executeScript` in the isolated world, which serializes its
 * source: it must stay self-contained, with no imports or module values.
 *
 * Colours are normalized here, through a 1x1 canvas, because only a page has
 * the CSS engine to resolve every colour syntax (oklch, color-mix, named).
 */

export type Rgb = [number, number, number];

export type RawColor = {
  rgb: Rgb;
  /** Painted background area, px². */
  background: number;
  /** Characters of text drawn in it. */
  text: number;
  /** Borders drawn in it. */
  border: number;
  /** SVG fill and stroke area, px². */
  graphic: number;
  /** Weight from buttons, links and the header logo. */
  accent: number;
};

export type RawFont = {
  family: string;
  stack: string;
  source: "webfont" | "system";
  tags: string[];
  weights: number[];
  text: number;
  sample: string;
};

export type RawTypeStep = {
  size: number;
  weight: number;
  lineHeight: string;
  letterSpacing: string;
  family: string;
  tag: string;
  sample: string;
  text: number;
};

export type RawGradient = {
  css: string;
  kind: "linear" | "radial" | "conic";
  colors: string[];
  area: number;
};

export type RawVariable = {
  name: string;
  value: string;
  kind: "color" | "length" | "shadow" | "font" | "motion" | "other";
};

export type RawPageData = {
  pageUrl: string;
  /** `<meta name="theme-color">` as hex, or "". */
  themeColor: string;
  /** Hex colours of custom properties named like brand, primary or accent. */
  brandColors: string[];
  colors: RawColor[];
  fonts: RawFont[];
  typeScale: RawTypeStep[];
  gradients: RawGradient[];
  variables: RawVariable[];
  radii: Record<string, number>;
  shadows: Record<string, number>;
  spacing: Record<string, number>;
  signals: {
    url: string;
    html: string;
    css: string;
    scriptSrc: string[];
    meta: Record<string, string[]>;
    cookies: Record<string, string>;
  };
};

export function collectPageData(): RawPageData {
  const MAX_ELEMENTS = 6000;
  const MAX_HTML = 250_000;
  const MAX_CSS = 300_000;
  const MAX_VARIABLES = 400;
  const viewportWidth = window.innerWidth || 1280;
  const viewportHeight = window.innerHeight || 800;
  // Below the first few screens counts less, and nothing can outweigh the page.
  const maxArea = viewportWidth * viewportHeight * 4;

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const colorCache = new Map<string, Rgb | null>();

  /** Resolves any CSS colour to sRGB, or null when it is invalid or mostly transparent. */
  const toRgb = (value: string): Rgb | null => {
    const cached = colorCache.get(value);
    if (cached !== undefined) return cached;
    let result: Rgb | null = null;
    if (context && value && value !== "transparent" && value !== "none") {
      // An invalid value leaves fillStyle unchanged: try two sentinels.
      context.fillStyle = "#010203";
      context.fillStyle = value;
      const first = context.fillStyle;
      context.fillStyle = "#030201";
      context.fillStyle = value;
      if (first !== "#010203" || context.fillStyle !== "#030201") {
        context.clearRect(0, 0, 1, 1);
        context.fillRect(0, 0, 1, 1);
        const data = context.getImageData(0, 0, 1, 1).data;
        if ((data[3] ?? 0) >= 90)
          result = [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0];
      }
    }
    colorCache.set(value, result);
    return result;
  };

  const toHex = ([r, g, b]: Rgb) =>
    "#" + [r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("");

  const colors = new Map<string, RawColor>();
  const addColor = (
    value: string,
    key: "background" | "text" | "border" | "graphic" | "accent",
    amount: number,
  ) => {
    if (amount <= 0) return;
    const rgb = toRgb(value);
    if (!rgb) return;
    const hex = toHex(rgb);
    let entry = colors.get(hex);
    if (!entry) {
      entry = { rgb, background: 0, text: 0, border: 0, graphic: 0, accent: 0 };
      colors.set(hex, entry);
    }
    entry[key] += amount;
  };

  // Families with a loaded (or loading) face are web fonts.
  const loadedFamilies = new Set<string>();
  try {
    document.fonts.forEach((face) => {
      if (face.status === "loaded" || face.status === "loading") {
        loadedFamilies.add(
          face.family.replace(/["']/g, "").trim().toLowerCase(),
        );
      }
    });
  } catch {
    // No FontFaceSet: only installed fonts can be detected.
  }
  const GENERIC_FAMILIES = new Set([
    "serif",
    "sans-serif",
    "monospace",
    "cursive",
    "fantasy",
    "math",
    "emoji",
    "fangsong",
  ]);
  /** Keywords for the platform's own fonts, by the name shown for them. */
  const SYSTEM_KEYWORDS = new Map([
    ["-apple-system", "System UI"],
    ["blinkmacsystemfont", "System UI"],
    ["system-ui", "System UI"],
    ["ui-sans-serif", "System UI"],
    ["ui-serif", "System Serif"],
    ["ui-monospace", "System Mono"],
    ["ui-rounded", "System Rounded"],
  ]);
  const installedCache = new Map<string, boolean>();
  /** An installed font: text set in it measures unlike a generic fallback. */
  const isInstalled = (family: string) => {
    const key = family.toLowerCase();
    const cached = installedCache.get(key);
    if (cached !== undefined) return cached;
    const sample = "mmmmmmmmmmwwwwwlli 0123456789";
    const installed =
      context !== null &&
      ["monospace", "serif", "sans-serif"].some((generic) => {
        context.font = `72px ${generic}`;
        const fallbackWidth = context.measureText(sample).width;
        context.font = `72px "${family.replace(/"/g, "")}", ${generic}`;
        return context.measureText(sample).width !== fallbackWidth;
      });
    installedCache.set(key, installed);
    return installed;
  };
  const familyCache = new Map<
    string,
    { family: string; source: "webfont" | "system" }
  >();
  /** The family that renders: the first in the stack the page can use. */
  const resolveFamily = (stack: string) => {
    const cached = familyCache.get(stack);
    if (cached) return cached;
    const families = stack
      .split(",")
      .map((part) => part.replace(/["']/g, "").trim())
      .filter(Boolean);
    let resolved: { family: string; source: "webfont" | "system" } = {
      family: families.at(-1) ?? "Unknown",
      source: "system",
    };
    for (const family of families) {
      const lower = family.toLowerCase();
      const keyword = SYSTEM_KEYWORDS.get(lower);
      if (keyword) resolved = { family: keyword, source: "system" };
      else if (GENERIC_FAMILIES.has(lower))
        resolved = { family, source: "system" };
      else if (loadedFamilies.has(lower))
        resolved = { family, source: "webfont" };
      else if (isInstalled(family)) resolved = { family, source: "system" };
      else continue;
      break;
    }
    familyCache.set(stack, resolved);
    return resolved;
  };

  const fonts = new Map<string, RawFont>();
  const typeSteps = new Map<string, RawTypeStep>();
  const gradients = new Map<string, RawGradient>();
  const radii: Record<string, number> = {};
  const shadows: Record<string, number> = {};
  const spacing: Record<string, number> = {};
  const bump = (record: Record<string, number>, key: string) => {
    record[key] = (record[key] ?? 0) + 1;
  };

  /** Splits CSS on top-level commas, keeping commas inside brackets. */
  const splitTopLevel = (value: string) => {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let index = 0; index < value.length; index++) {
      const char = value[index];
      if (char === "(") depth++;
      else if (char === ")") depth--;
      else if (char === "," && depth === 0) {
        parts.push(value.slice(start, index).trim());
        start = index + 1;
      }
    }
    parts.push(value.slice(start).trim());
    return parts.filter(Boolean);
  };

  const COLOR_TOKEN =
    /#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)/gi;

  const addGradients = (backgroundImage: string, area: number) => {
    if (!backgroundImage.includes("gradient(")) return;
    for (const layer of splitTopLevel(backgroundImage)) {
      const match = /^(?:repeating-)?(linear|radial|conic)-gradient\(/.exec(
        layer,
      );
      if (!match) continue;
      const css = layer.replace(/\s+/g, " ");
      const existing = gradients.get(css);
      if (existing) {
        existing.area += area;
        continue;
      }
      const stops = (css.match(COLOR_TOKEN) ?? [])
        .map((token) => toRgb(token))
        .filter((rgb): rgb is Rgb => rgb !== null)
        .map(toHex);
      if (stops.length < 2) continue;
      gradients.set(css, {
        css,
        kind: match[1] as RawGradient["kind"],
        colors: [...new Set(stops)].slice(0, 6),
        area,
      });
    }
  };

  const directText = (element: Element) => {
    let length = 0;
    let text = "";
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const value = (node.nodeValue ?? "").replace(/\s+/g, " ").trim();
      if (!value) continue;
      length += value.length;
      if (text.length < 80) text = `${text} ${value}`.trim();
    }
    return { length, text: text.slice(0, 80) };
  };

  const HEADING = /^h[1-6]$/;
  const MONO_TAGS = new Set(["code", "pre", "kbd", "samp"]);
  const UI_TAGS = new Set(["button", "input", "select", "textarea", "label"]);
  const ACCENT_SELECTOR =
    "button, [role='button'], input[type='submit'], input[type='button'], a";
  const roleTag = (element: Element) => {
    const tag = element.tagName.toLowerCase();
    if (HEADING.test(tag)) return tag;
    if (MONO_TAGS.has(tag) || element.closest("pre, code")) return "code";
    if (UI_TAGS.has(tag) || element.closest("button, nav")) return "ui";
    return "body";
  };

  const isVisible = (element: Element) => {
    if (typeof element.checkVisibility === "function") {
      return element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      });
    }
    return true;
  };

  const toPx = (value: string) => {
    const number = Number.parseFloat(value);
    return Number.isFinite(number) ? number : 0;
  };

  const root = document.documentElement;
  const rootStyle = getComputedStyle(root);
  const documentArea = Math.min(
    maxArea,
    Math.max(root.scrollWidth, viewportWidth) *
      Math.max(root.scrollHeight, viewportHeight),
  );
  // The canvas behind everything: html's background, else body's, else white.
  const canvasBackground =
    [
      rootStyle.backgroundColor,
      document.body ? getComputedStyle(document.body).backgroundColor : "",
    ].find((value) => toRgb(value) !== null) ?? "#ffffff";
  addColor(canvasBackground, "background", documentArea);

  const elements = document.body
    ? Array.from(document.body.querySelectorAll("*")).slice(0, MAX_ELEMENTS)
    : [];
  const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "META",
    "LINK",
    "BR",
  ]);

  for (const element of elements) {
    if (SKIP_TAGS.has(element.tagName)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (!isVisible(element)) continue;
    const style = getComputedStyle(element);
    const area = Math.min(rect.width * rect.height, maxArea);
    const isSvgPart =
      element instanceof SVGElement && element.tagName.toLowerCase() !== "svg";

    if (isSvgPart) {
      addColor(style.fill, "graphic", area);
      addColor(style.stroke, "graphic", area * 0.3);
      // A logo in the header is the brand's own colour.
      if (element.closest("header a, nav a, a[href='/']")) {
        addColor(style.fill, "accent", area * 2);
      }
      continue;
    }

    addColor(style.backgroundColor, "background", area);
    addGradients(style.backgroundImage, area);
    if (
      element.matches(ACCENT_SELECTOR) &&
      rect.width * rect.height < viewportWidth * 200
    ) {
      addColor(style.backgroundColor, "accent", Math.max(area, 2000));
      addColor(style.color, "accent", 600);
    }

    const borderWidth =
      toPx(style.borderTopWidth) + toPx(style.borderBottomWidth);
    if (borderWidth > 0 && style.borderTopStyle !== "none") {
      addColor(style.borderTopColor, "border", 1);
    }

    const radius = style.borderTopLeftRadius;
    if (radius && radius !== "0px") {
      const px = toPx(radius);
      const key = radius.endsWith("%")
        ? radius
        : px >= 999
          ? "9999px"
          : `${Math.round(px)}px`;
      if (key !== "0px") bump(radii, key);
    }
    if (style.boxShadow && style.boxShadow !== "none")
      bump(shadows, style.boxShadow);

    for (const value of [
      style.paddingTop,
      style.paddingRight,
      style.paddingBottom,
      style.paddingLeft,
      style.marginTop,
      style.marginBottom,
      style.rowGap,
      style.columnGap,
    ]) {
      const px = Math.round(toPx(value));
      if (px > 0 && px <= 256) bump(spacing, String(px));
    }

    const { length, text } = directText(element);
    if (length === 0) continue;
    addColor(style.color, "text", length);

    const tag = roleTag(element);
    const stack = style.fontFamily;
    const { family, source } = resolveFamily(stack);
    const weight = Number.parseInt(style.fontWeight, 10) || 400;
    const font = fonts.get(family) ?? {
      family,
      stack,
      source,
      tags: [],
      weights: [],
      text: 0,
      sample: text,
    };
    font.text += length;
    if (!font.tags.includes(tag)) font.tags.push(tag);
    if (!font.weights.includes(weight)) font.weights.push(weight);
    fonts.set(family, font);

    const size = Math.round(toPx(style.fontSize) * 10) / 10;
    const stepKey = `${size}|${weight}|${family}`;
    const step = typeSteps.get(stepKey) ?? {
      size,
      weight,
      lineHeight: style.lineHeight,
      letterSpacing: style.letterSpacing,
      family,
      tag,
      sample: text,
      text: 0,
    };
    step.text += length;
    // A heading names the step better than the body text that shares it.
    if (HEADING.test(tag) && !HEADING.test(step.tag)) {
      step.tag = tag;
      step.sample = text;
    }
    typeSteps.set(stepKey, step);
  }

  // Custom properties: computed style lists them in current browsers;
  // same-origin stylesheets fill in the rest.
  const variableNames = new Set<string>();
  for (let index = 0; index < rootStyle.length; index++) {
    const name = rootStyle.item(index);
    if (name.startsWith("--")) variableNames.add(name);
  }
  const sheetTexts: string[] = [];
  let cssLength = 0;
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // Cross-origin stylesheet.
    }
    for (const rule of Array.from(rules)) {
      const text = rule.cssText;
      if (cssLength < MAX_CSS) {
        sheetTexts.push(text);
        cssLength += text.length;
      }
      if (variableNames.size >= MAX_VARIABLES) continue;
      if (
        rule instanceof CSSStyleRule &&
        /(^|,)\s*(:root|html)\b/.test(rule.selectorText)
      ) {
        for (let index = 0; index < rule.style.length; index++) {
          const name = rule.style.item(index);
          if (name.startsWith("--")) variableNames.add(name);
        }
      }
    }
  }
  const supports = (property: string, value: string) => {
    try {
      return CSS.supports(property, value);
    } catch {
      return false;
    }
  };
  const variableKind = (name: string, value: string): RawVariable["kind"] => {
    const lowerName = name.toLowerCase();
    if (
      /font|family|typeface/.test(lowerName) &&
      !/size|weight|leading|tracking/.test(lowerName)
    )
      return "font";
    if (/shadow/.test(lowerName) && supports("box-shadow", value))
      return "shadow";
    if (supports("color", value)) return "color";
    if (
      /duration|delay|ease|easing|transition|animat/.test(lowerName) ||
      /^(cubic-bezier|steps)\(|^-?[\d.]+m?s$/.test(value)
    )
      return "motion";
    if (supports("width", value) && /\d/.test(value)) return "length";
    return "other";
  };
  const variables = Array.from(variableNames)
    .filter((name) => !name.startsWith("--tw-"))
    .slice(0, MAX_VARIABLES)
    .map((name) => {
      const value = rootStyle.getPropertyValue(name).trim().slice(0, 200);
      return { name, value, kind: variableKind(name, value) };
    })
    .filter(({ value }) => value !== "");
  const brandColors = variables
    .filter(
      ({ name, kind }) =>
        kind === "color" && /brand|primary|accent/i.test(name),
    )
    .map(({ value }) => toRgb(value))
    .filter((rgb): rgb is Rgb => rgb !== null)
    .map(toHex)
    .slice(0, 8);

  const meta: Record<string, string[]> = {};
  for (const element of Array.from(document.querySelectorAll("meta"))) {
    const name = (
      element.getAttribute("name") ??
      element.getAttribute("property") ??
      element.getAttribute("http-equiv") ??
      ""
    ).toLowerCase();
    const content = element.getAttribute("content");
    if (!name || content === null) continue;
    (meta[name] ??= []).push(content.slice(0, 500));
  }

  const cookies: Record<string, string> = {};
  try {
    for (const pair of document.cookie.split(";")) {
      const [name, ...rest] = pair.split("=");
      if (name?.trim())
        cookies[name.trim().toLowerCase()] = rest
          .join("=")
          .trim()
          .slice(0, 200);
    }
  } catch {
    // Sandboxed frames can't read cookies.
  }

  const themeColorRgb = toRgb(meta["theme-color"]?.[0] ?? "");

  return {
    pageUrl: location.href,
    themeColor: themeColorRgb ? toHex(themeColorRgb) : "",
    brandColors,
    colors: Array.from(colors.values()),
    fonts: Array.from(fonts.values()),
    typeScale: Array.from(typeSteps.values()),
    gradients: Array.from(gradients.values()),
    variables,
    radii,
    shadows,
    spacing,
    signals: {
      url: location.href,
      html: root.outerHTML.slice(0, MAX_HTML),
      css: sheetTexts.join("\n").slice(0, MAX_CSS),
      scriptSrc: Array.from(document.scripts)
        .map((script) => script.src)
        .filter(Boolean)
        .slice(0, 300),
      meta,
      cookies,
    },
  };
}
