// Extracts og:image, favicon, title, and description from the current page.
// The popup injects this function into the active tab with
// browser.scripting.executeScript, which serializes its source. It must stay
// self-contained: no references to imports or module-level values.
import type { PageMetadata } from "@/types";
export function extractPageMetadata(): PageMetadata {
  const getMeta = (name: string) =>
    document.querySelector(`meta[name='${name}']`)?.getAttribute("content") ||
    document
      .querySelector(`meta[property='${name}']`)
      ?.getAttribute("content") ||
    "";

  const resolveHref = (href: string) => {
    try {
      return new URL(href, document.baseURI).href;
    } catch {
      return "";
    }
  };

  const getFavicon = () => {
    const selectors = [
      'link[rel="icon"]',
      'link[rel="shortcut icon"]',
      'link[rel~="icon"]',
      'link[rel="apple-touch-icon"]',
    ];
    for (const selector of selectors) {
      const href = document
        .querySelector(selector)
        ?.getAttribute("href")
        ?.trim();
      if (!href) continue;
      const resolved = resolveHref(href);
      if (resolved) return resolved;
    }
    return "";
  };

  const title =
    document.title || document.querySelector("title")?.textContent || "";
  const description = getMeta("description") || getMeta("og:description") || "";
  const ogImage = getMeta("og:image") || "";
  const favicon = getFavicon();

  return { title, description, ogImage, favicon };
}
