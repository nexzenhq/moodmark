# Moodmark

Moodmark is an open-source browser extension where bookmarks meet a mood board. Save website inspirations, images and videos in one place, tag them, lay them out on a canvas and pull a site's design apart (stack, palette, type). No more lost tabs and screenshots.

## What makes Moodmark special?

### 1. Yours, not ours

There is no Moodmark server. Everything lives in the browser, and sync runs through the user's own Google Drive (`drive.appdata` only). Never add a backend, analytics or a network call that sends user data anywhere the user did not choose.

### 2. Works in every browser

Moodmark targets Chrome, Edge, Brave, Arc and Firefox. Prefer APIs that work across all of them (`identity.launchWebAuthFlow` over `getAuthToken`, for example) and check Firefox when touching the manifest or browser APIs.

## A note from Ard

I like ambitious ideas, simple systems, and software that feels obvious. Do not preserve complexity just because it already exists. Do not introduce machinery because it looks architecturally impressive. Understand the real constraint, then fight for the smallest model that makes the correct behavior unsurprising.

Channel both "measure twice, cut once" and "yagni". Fight scope creep. Try to honor the dev's intent in both a minimal and realistic fashion. If you do not know the answer or do not understand something, say so, instead of guessing.

The rest of this document is meant to help you navigate the codebase and make changes effectively. Think of these instructions less as "hard rules", more as "good defaults". The developer's preferences should be able to override anything here.

**Questions are read-only.** If the developer asks a question, answer it. Do not edit files until they ask for a change.

## Hit every surface

The most common defect in this repo is a change that works on the path you tested and is missing everywhere else. Before calling work done, walk this list and say which entries applied:

- **Entry points.** Popup (save a site), the moodmarks tab pages (Board, Media, Canvas, Explore, Settings), the edit view panel, the save-media window opened from the right-click menu, and the bottom nav actions for each page. Fixing one is not fixing the feature.
- **Reverse states.** Every way in needs a way out and a way to see it: delete and undo (toast and Cmd/Ctrl+Z), select mode on and off, live previews on and off, sign in and sign out. A one-way door is a bug.
- **Stored data.** A new or changed stored field needs Drive sync (`src/lib/sync/`), backup export and import (`src/lib/backup/`), and writes through `withWriteLock`. Say so if a field is deliberately left out of sync.

## Verifying

- Before handing back or pushing, run `bun run verify` (runs `check`, `lint`, `format:check`, and `test`). Also run `bun run build` when changing entrypoints, `wxt.config.ts`, `scripts/vite/`, dependencies, or assets, and `bun run build:firefox` when changing the manifest or browser APIs.
- Add tests next to the code (`*.test.ts`) only for real user-facing behavior or non-trivial regressions. Skip smoke tests and standalone test files for tiny fixes.
- For UI changes, run `bun run dev` and walk the changed flow across every surface above before calling it done. Use WXT's throwaway browser profile with sample data instead of Playwright or Puppeteer.

## Pull requests

- Never make a PR unless the developer explicitly asks you to do so.
- Conventional commit titles, plain language: `fix(canvas): dropped images no longer land off screen`.
- Body: the problem in a sentence or two, then how you fixed it. In Verification, list your proof.
- UI changes need before/after images; motion or timing needs a short video. Upload PR evidence to GitHub, never commit PR-only screenshots or assets.
- When babysitting: call `watch_pull_request` and end your turn. Do not poll or sleep. Verify each bot finding against the source, fix real ones, dismiss false positives with a written reason. Stay quiet when nothing is new; stop when bots are green on the latest commit.
- Do not commit implementation plans, research notes, or agent scratch files (keep temporary material outside the worktree).

## Where code lives

- `src/entrypoints/` holds the WXT entrypoints. `background.ts` is the worker (context menus, header rules, analysis, sync triggers), `moodmarks/` is the main tab, `popup/` saves the current site, `save-media/` is the window the right-click menu opens, `options/` redirects to Settings, and `preview-frame.content.ts` runs inside the edit preview and canvas iframes.
- `src/entrypoints/moodmarks/pages/` holds one file per page. Capitalized files are auto-discovered; see [docs/pages.md](docs/pages.md).
- `src/lib/` holds logic by feature: `bookmarks/`, `media/`, `canvas/`, `analysis/`, `sync/`, `backup/`. Shared helpers sit at the top level (`write-lock.ts`, `undo.tsx`, `preferences.ts`, `mount-app.tsx`).
- `src/stores/` holds Nanostores atoms for state shared inside one document. Read [docs/state.md](docs/state.md) before adding state.
- `src/components/` holds React UI by feature. Base controls are shadcn components in `components/ui/`.
- `src/hooks/` holds shared React hooks, `src/types/` shared types.
- `scripts/` builds the tech and Google Fonts data in `public/analysis/` and trims Excalidraw at build time (`scripts/vite/`).
- `docs/` explains each subsystem. Read the matching one before changing [sync](docs/sync.md), [canvas](docs/canvas.md), [design analysis](docs/analysis.md), [boot](docs/boot.md), [pages](docs/pages.md) or [state](docs/state.md), and update it when behavior changes.

## Taste

- Pick state with [docs/state.md](docs/state.md): React state for one component, a Nanostores atom inside one document, a WXT storage item across reloads or entrypoints. Keep mutations behind named functions next to the store.
- Wrap every library read-change-write in `withWriteLock` so the popup, tabs, save window and worker never overwrite each other.
- Destructive actions offer undo through `offerUndo` in `src/lib/undo.tsx`, which also wires Cmd/Ctrl+Z.
- Register service worker listeners synchronously inside `defineBackground()` so the browser wakes the worker for them.
- Keep `@excalidraw/excalidraw` pinned to its exact version. A bump needs its own PR and a full canvas walkthrough.
- Use `useEffect` only to sync with an external source like storage changes, `window` events or Excalidraw. Derive state in render and act in handlers.
- No continuously repainting animations; they peg the GPU on high-refresh displays. Import motion as `import { motion } from "motion/react"`.
- Inferred types over annotations. `any` is the enemy (`typescript/no-explicit-any` enforces this).
- Skip comments that restate the code. Write a short comment above a function for how it is used, or for a browser quirk, timing constraint, or invariant the code cannot show.
- Use `bun` as the package manager.
- Use early returns whenever possible to keep control flow flat.
- Always use Tailwind classes for styling. Put base control styles in `components/ui/` so call sites do not restyle `Button` or `Switch` from scratch.
- Use descriptive names, with a `handle` prefix for event handlers (`handleClick`, `handleKeyDown`), and prefer `const` arrow functions (`const toggle = () =>`).
- Implement accessibility features on elements: real buttons and labels first, then `aria-label`, `tabIndex` and key handlers where needed. `jsx-a11y` is on; disable a rule only inline with a written reason.
- If a rule here fights the task in front of you, say so loudly and get a human sign-off before breaking it.

## how to use reference github repo link

When the user provides a GitHub repo link as a reference, you may clone it inside ./.ref/ without Git metadata so there's no Git conflict with the main repo. After cloning, thoroughly analyze the code, especially any code related to the user's request, but DO NOT TRY TO RUN THE CODE in it unless explicitly ordered by the user.
