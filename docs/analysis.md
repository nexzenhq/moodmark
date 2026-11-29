# Design analysis

The edit view's Design Analysis tab: a site's stack, palette, typography, gradients and tokens. Code: `src/lib/analysis/`, UI: `src/components/moodmarks/design-analysis/`.

## When it runs

| Trigger                      | Where it reads the page                      |
| ---------------------------- | -------------------------------------------- |
| Saved from the popup         | The live tab (`analysis:run-tab`)            |
| Tab opened, analysis stale   | The edit preview iframe, else a hidden tab   |
| Refresh button               | Same as above                                |
| User browses to the bookmark | That tab, if the analysis is stale (passive) |

Stale means missing, older than 30 days, or made for a different URL (`isAnalysisStale`). The background runs every analysis (`run.ts`) and joins duplicate requests per bookmark.

## How it reads a page

- `collect-page.ts` runs in the isolated world: computed styles, colours normalized through a 1x1 canvas, loaded fonts via `document.fonts`, custom properties, plus stack signals (meta, script src, HTML, same-origin CSS, cookies).
- `collect-globals.ts` runs in the page's own world (`world: "MAIN"`) for JS globals and element properties. The page can tamper with it, so `run.ts` sanitizes the result.
- Response headers come from one background `fetch`, aborted after the headers.
- `palette.ts` clusters colours in OKLab and assigns roles. `build-design.ts` builds the other sections.

## Preview iframe protocol

The panel posts `moodmark:analyze` to the preview iframe. `preview-frame.content.ts` accepts it only from the parent window at the extension's origin, acks, and sends `analysis:run-frame`; the background uses `sender.tab.id` and `sender.frameId`. No ack in 1s (always the case in Firefox, which lacks `location.ancestorOrigins`), or a failure, falls back to `analysis:run-url` (a muted, inactive tab that is always closed).

## Stack data

From [enthec/webappanalyzer](https://github.com/enthec/webappanalyzer) (GPL-3.0), pinned in `tech-source.ts`. `bun run tech-data` rebuilds `public/analysis/`:

- `tech-patterns.json`: signals we can check cheaply (no dns, robots, xhr, script bodies).
- `tech-meta.json`: categories, descriptions, icons, websites.

Only the background loads them, while analysing. Each detected tech's metadata is saved with the analysis. Icons load from jsDelivr at the same commit, with a letter fallback.

## Font links

Each font gets one link button (`font-links.ts`): its Google Fonts page when the page loads it from Google's CSS API, or its name is in `public/analysis/google-fonts.json` (all Google families, rebuilt with `bun run font-data`), else a Google search from the Settings template (`{name}` is the family, default `{name} font family`).

## Storage

`local:moodmark_analyses`, keyed by bookmark id, with its own write lock. Saving drops analyses of deleted bookmarks; clearing the library clears them. Not part of backups: an analysis can always be redone.

## Tests

`bun test` covers the matcher (against the bundled data), OKLab maths, palette roles, spacing grids and shadow cleanup.
