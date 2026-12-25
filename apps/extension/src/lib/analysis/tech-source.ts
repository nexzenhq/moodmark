/**
 * The enthec/webappanalyzer commit the stack data and its icons come from.
 * `scripts/build-tech-data.ts` reads it; rerun that script after bumping it.
 */
export const TECH_DATA_SHA = "7dba7bf3e8b4f25c6a5b4b2c9f5e7a0e73e6a1bf";

const ICON_BASE = `https://cdn.jsdelivr.net/gh/enthec/webappanalyzer@${TECH_DATA_SHA}/src/images/icons/`;

/** The icon's CDN URL, or "" when the tech has none. */
export const getTechIconUrl = (icon: string | undefined): string =>
  icon ? ICON_BASE + encodeURIComponent(icon) : "";
