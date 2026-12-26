// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://moodmark.nexzen.sh",
  integrations: [sitemap()],
  // Every page keeps one URL with no trailing slash.
  trailingSlash: "never",
  // Pages build to privacy.html, which vercel.json serves at /privacy (cleanUrls).
  build: { format: "file" },
  vite: { plugins: [tailwindcss()] },
  // Managed via Astro's Fonts API (https://docs.astro.build/en/guides/fonts/)
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Geist",
      cssVariable: "--font-geist",
      weights: ["400 600"],
      fallbacks: ["sans-serif"],
    },
  ],
});
