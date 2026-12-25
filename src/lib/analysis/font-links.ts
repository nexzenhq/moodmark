/**
 * Where a detected font leads: its Google Fonts page when it is one, else a
 * web search built from the user's template.
 */

/** "Inter Tight" and "InterTight" match. */
const normalizeFamily = (family: string) =>
  family.toLowerCase().replace(/[^a-z0-9]/g, "");

const GOOGLE_CSS_URL = /fonts\.googleapis\.com\/css2?\?([^"'\s)<>]+)/g;

/** Families a page loads from Google Fonts' CSS API (<link> or @import). */
export const googleFamiliesInPage = (...sources: string[]): string[] => {
  const families = new Set<string>();
  for (const source of sources) {
    for (const [, query = ""] of source.matchAll(GOOGLE_CSS_URL)) {
      const params = new URLSearchParams(query.replace(/&amp;/g, "&"));
      for (const value of params.getAll("family")) {
        // css2: one family per param; css (v1): "A|B:400,700".
        for (const part of value.split("|")) {
          const name = part.split(":")[0]?.trim();
          if (name) families.add(name);
        }
      }
    }
  }
  return [...families];
};

/** The Google family a detected family is, from a list of known names. */
export const matchGoogleFamily = (
  family: string,
  known: Iterable<string>,
): string | undefined => {
  const target = normalizeFamily(family);
  for (const name of known) {
    if (normalizeFamily(name) === target) return name;
  }
  return undefined;
};

let googleFamilies: Promise<Map<string, string>> | null = null;

/** Every Google Fonts family, keyed by normalized name. Read once, lazily. */
const loadGoogleFamilies = () => {
  googleFamilies ??= fetch(
    browser.runtime.getURL("/analysis/google-fonts.json"),
  )
    .then((response) => response.json() as Promise<string[]>)
    .then(
      (names) =>
        new Map(names.map((name) => [normalizeFamily(name), name] as const)),
    )
    .catch((cause) => {
      console.error("Could not load the Google Fonts list.", cause);
      googleFamilies = null;
      return new Map<string, string>();
    });
  return googleFamilies;
};

export const findGoogleFamily = async (family: string) =>
  (await loadGoogleFamilies()).get(normalizeFamily(family));

export const googleFontsUrl = (family: string) =>
  `https://fonts.google.com/specimen/${family.trim().replace(/\s+/g, "+")}`;

export const DEFAULT_FONT_SEARCH_TEMPLATE = "{name} font family";

/** A template without `{name}` gets the family in front. */
export const fontSearchUrl = (family: string, template: string) => {
  const pattern = template.trim() || DEFAULT_FONT_SEARCH_TEMPLATE;
  const query = pattern.includes("{name}")
    ? pattern.replaceAll("{name}", family)
    : `${family} ${pattern}`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
};
