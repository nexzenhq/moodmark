# Canvas

Boards to lay out moodmarks, images and videos on, and draw over them. Built on `@excalidraw/excalidraw`, pinned to exactly `0.18.1`. Collaboration and Drive sync are not part of it yet.

## Layers

Bottom to top:

1. The board's color, a plain `div`. Excalidraw's own background stays transparent.
2. **The underlay**: live sites, screenshots, videos and linked images, as DOM nodes.
3. Excalidraw's canvas, with everything drawn.
4. Each site's "open in a new tab" link, in scene coordinates like the underlay.
5. The tray, the context bar and the nav.

Sites are under the canvas so drawings can go on top of live ones. Excalidraw's own embeds can't do that: they sit above the canvas, never unload, and reload when their layer changes.

Each site, video or linked image is an Excalidraw **image element** showing one clear pixel (`PLACEHOLDER_FILE`). Excalidraw selects, moves, resizes, groups and undoes it like any image. What it stands for is in `customData.moodmark` (`src/types/canvas.ts`), read through `toCanvasItemData`, which rejects anything but web links: the data can come from an imported file.

`src/lib/canvas/underlay.ts` moves the nodes, outside React. Panning and zooming change one transform. Do not reorder the nodes in the DOM, which reloads their iframes; layers are a `z-index`.

Sites still take part in the layer order. `src/lib/canvas/cut-outs.ts` erases a site's area from the canvas when Excalidraw paints its placeholder, so drawings and images layered below it are hidden and those above are not.

## Live sites

`src/lib/canvas/live-sites.ts` picks which sites are live, at most `LIVE_SITE_LIMIT`. In order: the one being used, selected, hovered, pinned live, then visible ones while the Live toggle is on.

Using a site (double-click or Enter) turns off the canvas's pointer events. Leave with Exit site, Escape, or a click beside it. Escape inside a site is sent up by `preview-frame.content.ts`. Every other site is `inert`, so it can't take the keyboard. The sandbox has no `allow-top-navigation`.

A site that isn't live shows how it last looked on this board (`site-pictures.ts`), else its Moodmarks board screenshot, preview image or name. `site-capture.ts` takes these pictures after a site loads, when it is left, and just before it unloads, which waits for it. They stay in this browser and out of backups.

Reload site (a site's right-click menu, or Cmd/Ctrl+Shift+R with it selected or in use) loads it past the browser's cache: its content script fetches the styles and scripts anew, then reloads (`hard-reload.ts`). Where none answers, the iframe is replaced. A site kept as a screenshot is live only until its new picture is taken.

## Resizing a site

Dragging a corner scales a site. Dragging a side resizes the window its page is laid out in (`siteWidth`, or the height), at the same scale (`site-resize.ts`). Shift swaps the two. With several things selected, everything scales.

## The bridge

Excalidraw's docs say its toolbar and properties panel can't be customized, and it has no undo method. `src/lib/canvas/bridge.ts` is the only file that reaches past the documented API. It checks what it needs at startup; if anything is missing, `$canvasNativeUi` is set and Excalidraw's own UI shows instead. `canvas.css` hides that UI otherwise.

When upgrading Excalidraw, check the bridge, `cut-outs.ts`, `canvas.css`, and `scripts/vite/excalidraw.ts`.

## Storage

IndexedDB `moodmark-canvas` (`src/lib/canvas/db.ts`): `boards`, `scenes`, and `files` by SHA-256, shared by every board. A board keeps its own copy of image bytes, so deleting media never empties it, and removing something from a canvas never deletes it from the library.

Saves are merged by element version under a per-board Web Lock (`scene.ts`), so two tabs keep both tabs' work. Deleted elements are remembered for a week for that.

## Bundle

Only `Canvas.tsx` loads with the app. It lazy-loads `canvas-view.tsx`; nav actions may only import Excalidraw's _types_. `scripts/vite/excalidraw.ts` copies the fonts into the extension (without the 12 MB Chinese one), removes the CDN font fallback, and leaves out Mermaid and translations.

## Not supported

- Frames don't clip sites.
- SVG export and `.excalidraw` files, which would lose the sites.
