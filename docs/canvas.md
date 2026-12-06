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

Each site, video or linked image is an Excalidraw **embed** (`embeddable`) with its address in `link`. What else it stands for is in `customData.moodmark` (`src/types/canvas.ts`), read through `toCanvasItem`, which rejects anything but web links: the data can come from an imported file.

`src/lib/canvas/underlay.ts` moves the nodes, outside React. Panning and zooming change one transform. Do not reorder the nodes in the DOM, which reloads their iframes; layers are a `z-index`.

Sites still take part in the layer order, though Excalidraw paints embeds last. The bridge hands its canvas an image of one clear pixel in place of each item (`item-view.ts`); the scene keeps the embed. `src/lib/canvas/cut-outs.ts` erases a site's area from the canvas when Excalidraw paints its placeholder, so drawings and images layered below it are hidden and those above are not.

## Live sites

`src/lib/canvas/live-sites.ts` picks which sites are live, at most `LIVE_SITE_LIMIT`. In order: the one being used, selected, hovered, pinned live, then visible ones while the Live toggle is on.

Using a site (double-click or Enter) turns off the canvas's pointer events. Leave with Exit site, Escape, or a click beside it. Escape inside a site is sent up by `preview-frame.content.ts`. Every other site is `inert`, so it can't take the keyboard. The sandbox has no `allow-top-navigation`.

A site that isn't live shows how it last looked on this board (`site-pictures.ts`), else its Moodmarks board screenshot, preview image or name. `site-capture.ts` takes these pictures after a site loads, when it is left, and just before it unloads, which waits for it. They stay in this browser and out of backups.

Reload site (a site's right-click menu, or Cmd/Ctrl+Shift+R with it selected or in use) loads it past the browser's cache: its content script fetches the styles and scripts anew, then reloads (`hard-reload.ts`). Where none answers, the iframe is replaced. A player's always is: reloading itself, it would send YouTube no Referer. A site kept as a screenshot is live only until its new picture is taken.

## Players

A site that is a YouTube video or an X post shows with its site's own embed (`players.ts`, `player-session.ts`), laid out at the size it is drawn. Its data is an ordinary site's. It works as on excalidraw.com: live from when it is first in view, however small, and a click on its middle plays it and lets it be used. It plays on after it is left. When it isn't live yet it shows its thumbnail, so no pictures of it are taken. Players don't count toward `LIVE_SITE_LIMIT` and are never unloaded: all of YouTube's run in one process, and all of X's in another. An X post is as big as its card (`post-size.ts`): the card reports its height, and its width is X's 250 to 550. YouTube's player needs a Referer, which the background adds.

## Compatibility with Excalidraw

The scene itself is what excalidraw.com understands, so copying, saving, backups and a future `.excalidraw` export need no conversion of elements. Nothing Moodmark adds may need one: use a built-in element type, and keep extra data in `customData`, which Excalidraw hands back untouched. It drops element types it doesn't know. The board's color is outside the scene, and an export must add it as `appState.viewBackgroundColor`.

- There, an item shows as a web embed: playing if its site is on Excalidraw's list, else a gray card with its address. Embeds cover drawings there, whatever their layer.
- An embed made elsewhere becomes a site, laid out as wide as it is drawn. A link edited elsewhere moves the site to that address. `adoptEmbeds` in the controller and `toSceneElements` write that down in `customData`.
- Pasted addresses become sites, players, or images when they lead to one, and nothing is added to the library. Cmd/Ctrl+Shift+V, "Paste as plain text" in the right-click menu, or other text among them, keeps them text.
- What comes in goes through `compat.ts` first. It converts boards from before items were embeds, and sticky notes, which become rectangles. **Delete the sticky note part once a stable Excalidraw has them**; a test fails when it does.

## Resizing a site

Dragging any corner or side resizes freely, as Excalidraw does for embeds; Shift keeps the shape. For a site, that resizes the window its page is laid out in (`siteWidth`, and the height), at the same scale (`site-resize.ts`); with Shift, the site scales. An X post stays as tall as its card. With several things selected, sites keep their `siteWidth` and stretch.

## The bridge

Excalidraw's docs say its toolbar and properties panel can't be customized, and it has no undo method. `src/lib/canvas/bridge.ts` is the only file that reaches past the documented API. It checks what it needs at startup; if anything is missing, `$canvasNativeUi` is set and Excalidraw's own UI shows instead. `canvas.css` hides that UI otherwise.

When upgrading Excalidraw, check the bridge, `item-view.ts`, `cut-outs.ts`, `compat.ts`, `canvas.css`, and `scripts/vite/excalidraw.ts`.

## Storage

IndexedDB `moodmark-canvas` (`src/lib/canvas/db.ts`): `boards`, `scenes`, and `files` by SHA-256, shared by every board. A board keeps its own copy of image bytes, so deleting media never empties it, and removing something from a canvas never deletes it from the library.

Saves are merged by element version under a per-board Web Lock (`scene.ts`), so two tabs keep both tabs' work. Deleted elements are remembered for a week for that.

## Bundle

Only `Canvas.tsx` loads with the app. It lazy-loads `canvas-view.tsx`; nav actions may only import Excalidraw's _types_. `scripts/vite/excalidraw.ts` copies the fonts into the extension (without the 12 MB Chinese one), removes the CDN font fallback, and leaves out Mermaid and translations.

## Not supported

- Frames don't clip sites.
- SVG export and `.excalidraw` files, which would lose the sites.
