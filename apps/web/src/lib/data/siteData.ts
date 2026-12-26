import type { TMetadataIcons, TSiteData, TtwitterMetaData } from "@/types";

// The name, short_name and Android icons live in public/site.webmanifest.
export const siteData: TSiteData = {
  name: "Moodmark",
  publisher: "moodmark.nexzen.sh",
  baseUrl: import.meta.env.SITE, // set `site` in astro.config.mjs
  description:
    "A free, open-source browser extension for the sites, images and videos that inspire you. Live bookmarks, a canvas and design analysis. No account, no server.",
  // regenerate with `bun run generate:og`
  ogImage: {
    src: "/ogImage.webp",
    alt: "Bookmarks meets mood board. Moodmark's Board with live previews of saved sites.",
    width: 2400,
    height: 1260,
  },
  metadataColor: "#191919",
  author: {
    name: "Ardzero",
    url: "https://ardzero.com",
  },
  keywords: [
    "Moodmark",
    "bookmarks",
    "mood board",
    "browser extension",
    "design inspiration",
    "live bookmarks",
    "canvas",
    "design analysis",
  ],
  robotsDefault: { index: true, follow: true }, // { index: false, follow: false } hides the site from search engines
};

// regenerate with `bun run generate:icons` from public/favicon.svg
export const icons: TMetadataIcons = {
  icon: [
    { url: "/favicon.svg", type: "image/svg+xml" },
    { url: "/favicons/favicon.ico", sizes: "any" },
    { url: "/favicons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    { url: "/favicons/favicon-48x48.png", sizes: "48x48", type: "image/png" },
  ],
  shortcut: "/favicons/favicon.ico",
  apple: [
    {
      url: "/favicons/apple-touch-icon.png",
      sizes: "180x180",
      type: "image/png",
    },
  ],
};

// Twitter takes its title, description and image from the page's metadata.
export const twitterMetaData: TtwitterMetaData = {
  card: "summary_large_image",
  creator: "@ardzero_",
};

// Moodmark's source code. The repo moves here soon; until then this 404s.
export const REPO_URL = "https://github.com/nexzenhq/moodmark";
