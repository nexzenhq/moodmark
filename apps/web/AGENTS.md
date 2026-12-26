# Moodmark web

The site for Moodmark at moodmark.nexzen.sh: the landing page and the privacy policy. It's a static Astro site laid out like Ard's bunestro template, without React. The repo's root `AGENTS.md` covers the monorepo, pull requests and taste; this file adds what is specific to the site.

## Static and tiny

Every page pre-renders at build time. The only scripts are small Astro `<script>` blocks, so there are no islands to hydrate. Do not add a server route, analytics or anything that sends visitor data somewhere.

## Hosting

- Hosted on a Vercel Hobby account shared by several projects. Keep everything static: build-time image optimization, small payloads, no functions.
- Pages build to `privacy.html` (`build.format: "file"`), and `vercel.json` (`cleanUrls`) serves them at `/privacy`. URLs never end in a slash.

## Verifying

- Run `bun run verify` from the repo root before handing back. It type-checks `.astro` files with `astro check`.
- Run `bun run --filter @moodmark/web check:unused` (knip) after removing or moving code.
- Run `bun run --filter @moodmark/web build` when changing Astro config, dependencies, layouts, pages or assets.
- For UI changes, take screenshots as the root `AGENTS.md` describes (`bun run shot /route`). Restart a dev server you started after `bun add`, or pages fail with `504 Outdated Optimize Dep`.

## Astro gotchas

- `<ClientRouter />` is on, so a page `<script>` runs once per visit, not once per navigation. Put setup that touches page elements inside `onPageLoad` from `src/lib/helpers.ts`, and return a cleanup that removes listeners and observers. The setup runs on every page, so bail early when its elements are missing.
- The router swaps in each page's own `<html>`, so anything set on `document.documentElement` must be set again on `astro:before-swap` (see the `data-browser` script in `Layout.astro`).
- Lenis is recreated per page. Get it with `getLenis()` from `src/lib/lenis.ts`; never hold on to one across navigations.

## Where code lives

- `src/pages/` holds the routes, plus `robots.txt.ts`.
- `src/components/home/` holds the landing page sections; `src/components/utils/` holds `Metadata.astro` and `PageLoader.astro`.
- `src/lib/data/siteData.ts` holds site metadata, icons, social defaults and the repo URL. Edit it for site-wide metadata or the OG image.
- `src/lib/` holds client scripts (`lenis.ts`, `shaders.ts`) and helpers; `src/types/` holds shared types.
- `src/assets/screenshots/` holds screenshots and video captured from the real extension; `src/assets/svg/` holds the store logos.
- `scripts/` holds dev-only scripts: `shot.ts`, `generate-icons.ts` and `generate-og.ts`.

## Metadata images

- `public/favicon.svg` is the source icon. After changing it, run `bun run --filter @moodmark/web generate:icons` to rebuild `public/favicons/`.
- `public/ogImage.webp` is a 2400x1260 photo of the hero. With a dev server running, rebuild it with `bun run --filter @moodmark/web generate:og`.
- `public/site.webmanifest` lists the install icons and colours.

## Taste

- Fonts load through Astro's Fonts API (`astro.config.mjs` plus `<Font />` in `Layout.astro`) and map to `--font-*` tokens in `src/styles/global.css`.
- Merge classes with `cn` from `src/lib/utils.ts`.
- Keep each committed image under about 500 KB and each video under about 5 MB.
