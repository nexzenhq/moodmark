---
name: Plasmo to WXT port
overview: "Port Moodmark from the Plasmo app on `main` into this WXT worktree as a 1:1 visual/behavior copy: same storage keys, same screens, Chrome + Firefox. Moodboard moves to `moodmark.html`; options becomes a later-settings stub. No shadcn swap, no Drive/schema changes."
todos:
  - id: config-identity
    content: package.json identity, lenis + Inter, wxt.config manifest (Chrome/Firefox permissions), disable auto-icons, copy PNGs to public/
    status: completed
  - id: storage
    content: Port bookmark-storage.ts to wxt/utils/storage with same keys/shape/API
    status: completed
  - id: features-ui
    content: Copy features/* (skip count-button), strip plasmo- prefixes, @/ imports, public/ assets
    status: completed
  - id: entrypoints
    content: Port popup, moodmark.html moodboard (keep bookmark-iframe + layout class names), options stub, background icons, content metadata script
    status: completed
  - id: css
    content: Dump ALL Plasmo style.css into src/styles/legacy.css (iframe/grid/toast/scrollbars/Inter). Do not add any of it to globals.css. Import legacy.css only from popup + moodmark entrypoints.
    status: completed
  - id: dnr-iframes
    content: Port DNR header-strip rules 1+2 exactly (remove X-Frame-Options and CSP on sub_frame initiated by the extension). Same permissions. Verify third-party iframes actually render
    status: completed
  - id: verify
    content: tsc + chrome/firefox builds; smoke popup save, icon flip, moodboard iframe sizing + sites that send XFO/CSP, import/export
    status: completed
isProject: false
---

# Plasmo → WXT 1:1 port

Source of truth: Plasmo tree at `[/Users/farhanashhabnur/Documents/programming/side_projects/moodmark](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark)` (`main`). Target: this worktree (`migrate-wxt`).

## Locked decisions (from you)

- Visual/behavior 1:1. Strip `plasmo-` prefixes. Do **not** replace the hand-rolled widgets with shadcn in this pass. Leave existing shadcn (`src/components/ui/button.tsx`, Geist, TW4 tokens) in the repo for the future settings page.
- Moodboard lives at `**moodmark.html**` (WXT unlisted page). Popup “Open bookmarks” opens that URL, not options.
- **Options page exists now as a stub** for settings you’ll add later. No settings UI in this pass.
- **Chrome + Firefox** both working (Plasmo already does). No Drive. No `updatedAt`. Same bookmark/tag shape.
- **Iframe preview stack is non-negotiable.** Port the moodboard iframe CSS and the background DNR header-strip rules as-is. Do not replace with screenshots, `srcdoc`, a proxy, or “cleaner” layout CSS. This is how third-party pages render in the grid.
- **Plasmo CSS never goes in `globals.css`.** All of Plasmo `src/style.css` (iframe magic, grids, toasts, scrollbars, Inter, leftover animations) lands in [`src/styles/legacy.css`](src/styles/legacy.css). Import that file only from popup + moodmark entrypoints. `globals.css` stays the shadcn/TW4 scaffold so the later UI rework can delete `legacy.css` without untangling tokens.

## What the Plasmo app actually is

Four surfaces, local-only:

- **Popup** (`[src/popup.tsx](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/popup.tsx)`): tag picker, save/update/delete current tab, dark toggle, bookmark count.
- **Moodboard** (`[src/options.tsx](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/options.tsx)`): iframe grid, search/tag filter, import/export, favourites, edit/delete, Lenis scroll.
- **Background** (`[src/background.ts](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/background.ts)`): DNR strips `X-Frame-Options` + `CSP` on extension-initiated iframes; toolbar icon flips via downscaled `imageData` from `icon.png` / `icon_marked.png`.
- **Content** (`[src/content.tsx](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/content.tsx)`): answers `moodmark_extract_metadata`. The Shadow DOM overlay + `CountButton` are dead Plasmo starter. **Do not port those.**

Storage: `@plasmohq/storage` → `chrome.storage.local` keys `moodmark_bookmarks` and `moodmark_tags`. Keep those keys so a future same-ID store update (and JSON import) stays compatible. Unpacked Plasmo vs this worktree are different extension IDs, so live data will not auto-appear; use import JSON to copy.

```mermaid
flowchart LR
  popup[popup] -->|tabs.sendMessage| content[content script]
  content -->|title desc ogImage| popup
  popup -->|save| storage[(local:moodmark_bookmarks)]
  moodmark[moodmark.html] --> storage
  storage -->|onChanged| background[background]
  background -->|setIcon imageData| toolbar[toolbar icon]
  background -->|DNR| iframes[moodboard iframes]
```



## WXT file map


| Plasmo                          | WXT                                                              |
| ------------------------------- | ---------------------------------------------------------------- |
| `src/popup.tsx`                 | `[src/entrypoints/popup/](src/entrypoints/popup/)`               |
| `src/options.tsx`               | `src/entrypoints/moodmark/` (unlisted HTML)                      |
| (none)                          | `src/entrypoints/options/` (stub)                                |
| `src/background.ts`             | `[src/entrypoints/background.ts](src/entrypoints/background.ts)` |
| `src/content.tsx`               | `[src/entrypoints/content.ts](src/entrypoints/content.ts)`       |
| `src/features/*`                | `src/features/*` (same names, `@/` imports)                      |
| `assets/*.png`                  | `public/`                                                        |
| `src/style.css` (entire file)   | `src/styles/legacy.css` (do not merge into globals.css)          |


Drop: `count-button.tsx`, CSUI `getStyle` / hidden overlay, `@plasmohq/storage`, `plasmo` prefix in Tailwind.

## Config / identity

Update `[package.json](package.json)` from template `shadxt` to Plasmo identity: `name: moodmark`, version `0.2.5`, description/author from Plasmo. Add `lenis` and a bundled Inter font (`@fontsource-variable/inter` or equivalent). Do not switch popup/moodboard to Geist.

`[wxt.config.ts](wxt.config.ts)`:

- `manifest` as a function of `browser` so Firefox doesn’t get Chrome-only permission names if they fail validation. Start from Plasmo’s set: `storage`, `tabs`, `declarativeNetRequest`, plus Chrome extras `declarativeNetRequestWithHostAccess` / `declarativeNetRequestFeedback` only where the browser accepts them. Host: `<all_urls>` (needed for metadata + iframe DNR).
- `options_ui.open_in_tab: true` for the stub options page.
- **Disable `@wxt-dev/auto-icons`** for this pass. Default + marked toolbar states are the Plasmo PNGs; a generated SVG icon would fight `setIcon` and not match.
- Use `browser.*` everywhere (WXT polyfill), not raw `chrome.*`.

## Storage

Rewrite `[bookmark-storage.ts](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/features/bookmark-storage.ts)` onto WXT:

```ts
import { storage } from "wxt/utils/storage"
storage.defineItem<Bookmark[]>("local:moodmark_bookmarks", { fallback: [] })
```

Keep the same exported functions (`getBookmarks`, `addBookmark`, …) and `Bookmark` type so UI ports mechanically. Same default tags. No schema change.

## UI port (mechanical)

Copy feature components and both screens. Then:

- `plasmo-foo` → `foo`
- `dark:plasmo-foo` → `dark:foo`
- Theme class: `plasmo-dark` → `dark` (required by existing `[globals.css](src/styles/globals.css)` `@custom-variant dark (&:is(.dark *))`).
- `~features/...` → `@/features/...`
- Plasmo `data-base64:/assets/...` → `/gradient.png`, `/bg.png`, etc. from `public/`
- Keep custom `Button` `navbtn` variant, Lenis, toast helper, layout class names (`2grid`, `moodmark-cs-*`).
- Popup opens moodboard with `browser.tabs.create({ url: browser.runtime.getURL("/moodmark.html") })`.

Do **not** import `@/components/ui/button` in these screens.

**CSS split (for later UI rework):**

- [`src/styles/globals.css`](src/styles/globals.css): do **not** add Plasmo rules, Inter, iframe CSS, toast anims, or zinc scrollbars. Leave it as the current shadcn/TW4/Geist file.
- `src/styles/legacy.css`: dump of Plasmo `src/style.css` with `plasmo-` prefixes stripped (`plasmo-dark` selectors → `.dark`). Includes iframe magic, grid layouts, toasts, float, select-bar, scrollbars, Inter `@font-face` / font-family for these two pages.
- Import: popup `main.tsx` and moodmark `main.tsx` import `@/styles/globals.css` then `@/styles/legacy.css`. Options stub and future shadcn screens import **only** `globals.css`.

Options stub: empty-ish “settings later” page, same dark class wiring so it isn’t a white flash. No bookmark UI there.

## Iframe preview stack (do not simplify)

Two pieces must both land. Either one alone is broken.

**1. CSS “iframe magic”** from Plasmo [`src/style.css`](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/style.css) (lines 125–218). Copy **verbatim** into `src/styles/legacy.css` (not `globals.css`). Do not round the scale/margin numbers or convert this to Tailwind. It is a 2x-wide iframe scaled to 0.5 so the third-party page looks like a thumbnail:

- `.bookmark-iframe`: `width: 200%`, `height: 1080px`, `transform: scale(0.5)`, negative margins, `left: -50%`, border/shadow
- `iframe { overflow-clip-margin / overflow: clip }`
- Layout modifiers on `.bookmarks-container` / `.bookmark-iframe`: default 2-col, `moodmark-cs-threeColumn`, `moodmark-cs-long`, `moodmark-cs-fullscreen`, `moodmark-cs-mobile` (incl. the 1850px media query)

The moodboard cards must keep `className="bookmark-iframe"` on the `<iframe src={b.url}>` and the same layout class names on the container (`2grid`, `moodmark-cs-*`) so this CSS still matches.

**2. Background DNR** from Plasmo [`src/background.ts`](/Users/farhanashhabnur/Documents/programming/side_projects/moodmark/src/background.ts) `setupHeaderRemovalRules()`. Port the two dynamic rules unchanged (only `chrome.*` → `browser.*`):

- Rule 1: remove response header `X-Frame-Options` on `resourceTypes: ["sub_frame"]` where `initiatorDomains` is the extension id
- Rule 2: remove response header `Content-Security-Policy` on the same condition
- Register on `runtime.onInstalled` (same as Plasmo)

This is what lets sites that send `X-Frame-Options: DENY/SAMEORIGIN` or a frame-busting CSP still load inside the moodboard iframes. Scope stays extension-initiated subframes only, not all navigations.

Manifest must keep the DNR + host permissions that make this legal:

- `declarativeNetRequest`
- `declarativeNetRequestWithHostAccess` (Chrome; omit on Firefox only if the browser rejects it, then keep equivalent host access)
- `host_permissions: ["<all_urls>"]` (required for modifying third-party subframe headers)

If Firefox needs a different DNR field name, change only the manifest/API wrapper. Do not drop the rules.

## Background + content

Port icon logic as-is, with `browser.*` and public paths `/icon.png`, `/icon_marked.png`. Keep 16/32 `OffscreenCanvas` downscale (source PNGs are 512²). Refresh icons on tab activate/update and `moodmark_bookmarks` changes. DNR is covered in the section above, not optional.

Content script: `matches: ["<all_urls>"]`, no UI, `onMessage` → `extractPageMetadata()`. Replace the current Google-only template in `[content.ts](src/entrypoints/content.ts)`.

## Verify

- `bun run compile` + `bun run build` + `bun run build:firefox`
- Chrome: save from popup, icon flip, import/export, dark toggle, options stub
- **Iframe stack:** moodboard thumbnails still look like scaled full pages (not collapsed 1x iframes). Open a site known to send `X-Frame-Options` / frame CSP and confirm it still renders in the grid. Repeat on Firefox. If Firefox rejects a permission or DNR `initiatorDomains`, fix the wrapper, do not drop the rules.

## Out of scope

Drive / `updatedAt`, shadcn restyle, extra tab pages (`inspirations.html`), README polish beyond making it describe WXT commands and `moodmark.html`.