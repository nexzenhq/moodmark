# Moodmark

Bookmarks meets mood board. Save the sites, images and videos that inspire you in one place. No more lost tabs and screenshots.

[Website](https://moodmark.nexzen.sh) · [Privacy policy](https://moodmark.nexzen.sh/privacy) · Chrome Web Store (coming soon)

![Moodmark's Board: saved sites as live previews with tags, a favourite and the bottom nav](apps/web/src/assets/screenshots/board.webp)

Moodmark works in Chrome, Edge, Brave, Arc and Firefox. It's free and open source, and there is no Moodmark server: everything stays in your browser, and sync runs through your own Google Drive.

<table>
  <tr>
    <td><img src="apps/web/src/assets/screenshots/media.webp" alt="Media page with saved images and videos" /></td>
    <td><img src="apps/web/src/assets/screenshots/canvas.webp" alt="Canvas with sites and images laid out on an Excalidraw board" /></td>
  </tr>
  <tr>
    <td align="center"><b>Media</b>: images and videos from anywhere</td>
    <td align="center"><b>Canvas</b>: lay out and draw on your inspirations</td>
  </tr>
</table>

<p align="center">
  <img src="apps/web/src/assets/screenshots/analysis.webp" alt="Design analysis of a saved site showing its palette and typography" width="60%" />
  <br />
  <b>Design analysis</b>: a site's stack, palette and type
</p>

## What it does

- **Live bookmarks.** Save a site from the toolbar popup with tags and a favourite. The board shows each one live, or as a screenshot that loads the site on hover.
- **Images and videos.** Right-click any image or video to save it, or paste and drop files onto the Media page.
- **Canvas.** Lay out sites, images and videos on boards you can draw on, built on Excalidraw.
- **Design analysis.** Pull a saved site apart: its stack, palette, typography, gradients and tokens.
- **Sync and backup.** Free sync across devices through your Google Drive, plus import and export of your whole library.
- **Undo.** Deletes show an undo toast, and Cmd/Ctrl+Z brings them back.

## Install

The Chrome Web Store listing is on its way. Until then, build it yourself:

1. Run `bun install && bun run build`.
2. Open `chrome://extensions`, turn on **Developer mode** and click **Load unpacked**.
3. Pick `apps/extension/.output/chrome-mv3`.

## Privacy

- No account, no analytics, no Moodmark server.
- Your library stays in your browser.
- Sync is optional and only touches Moodmark's own hidden folder in your Google Drive (`drive.appdata`).
- Full details in the [privacy policy](https://moodmark.nexzen.sh/privacy).

## Development

Install dependencies with [Bun](https://bun.sh), then:

| Command               | What it does                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------- |
| `bun run dev`         | Starts a throwaway Chrome profile with the extension loaded                                 |
| `bun run dev:firefox` | Same, in Firefox                                                                            |
| `bun run dev:web`     | Runs the website locally                                                                    |
| `bun run shot /route` | Screenshots a website route (mobile and desktop) and reports errors                         |
| `bun run verify`      | Typecheck, lint, format check and tests                                                     |
| `bun run build`       | Production builds of every app (the extension lands in `apps/extension/.output/chrome-mv3`) |
| `bun run size`        | Checks the build against its size budgets (run after `build`)                               |
| `bun run zip`         | Packages the build for the store                                                            |

Run commands from the repo root. It is a Bun workspaces monorepo:

| App                                | What it is                         |
| ---------------------------------- | ---------------------------------- |
| [`apps/extension`](apps/extension) | The browser extension (WXT, React) |
| [`apps/web`](apps/web)             | The website at moodmark.nexzen.sh  |

Extension subsystem notes live in [`apps/extension/docs/`](apps/extension/docs). Agents (and humans) should start with [AGENTS.md](AGENTS.md).

## License

The code is [GPL-3.0](LICENSE). The Moodmark name and logo are not covered by it; see [TRADEMARKS.md](TRADEMARKS.md).

## Feature Roadmap

### Next up (in order)

1. [x] Merge the Drive sync PR ([#13](https://github.com/nexzenhq/moodmark/pull/13))
2. [ ] Bring over DX improvements from the Mitty extension repo
3. [x] Turn the repo into a monorepo (`apps/extension` + `apps/web`)
4. [x] Add the Moodmark website in `apps/web` at moodmark.nexzen.sh (landing page + privacy policy, needed to publish the Google consent screen)
5. [ ] Publish the Google consent screen
6. [ ] Submit to the Chrome Web Store

### Features

- [x] Favourite tag on the popup
- [x] Add favicons in front of the site names
- [x] add undo button on the toast when someone deletes a bookmark or bookmarks
- [x] cntrl/cmd + z should undo delete (unless a text input is selected)
- [x] Add custom backgrounds
- [x] Edit / delete tags in settings
- [x] Default open tags settings (what tags should be shown whenever they open Moodmark, default would be all)
- [x] Add dialog to import so user can choose to either import all or select specific sites to import
- [x] Static image previews: with the live toggle off, cards show screenshots taken from the board and load the site on hover
- [x] images & videos board (/media + right click context menu on imgs/videoes to save images or videos with optional tag and custom title) (cltr/cmd+v and drag and drop should work for imgs on image board)
- [x] add display options to moodmark boad
- [x] design analysis tab add
- [x] Design analysis
- [x] excalidraw board (Canvas Mode) (should have ability to drag and drop a saved moodmark/img/video directly on to the canvas)
- [ ] improve gallery viewer
- [ ] make setting a dialog
- [x] Free syncing across devices using GDrive (moodmarks, media, tags)
- [ ] canvas live collab session like excalidraw.com
- [ ] Arrow down to hide the bottom nav
