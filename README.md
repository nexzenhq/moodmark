# Moodmark

> **Deprecated: legacy Plasmo build**
>
> This branch (`legacy-plasmo-build`) is the last **Plasmo**-based version of Moodmark. It is **not** under active development.
>
> - Don’t open feature PRs here
> - Critical/trivial bugfixes only
> - Active work lives on **`main`** (WXT rewrite)
>
> Kept for reference and anyone who still needs the Plasmo-era source.

---

Bookmarks meets mood board. Save your favorite website inspirations in one place. No more lost tabs and screenshots.

Repo: [github.com/ardzero/moodmark](https://github.com/ardzero/moodmark)

> Requires [Bun](https://bun.com/). This build uses [Plasmo](https://docs.plasmo.com/), React, and Tailwind CSS v3.

## Tech stack

[![Bun](https://img.shields.io/badge/Bun-000000?style=flat&logo=bun&logoColor=white)](https://bun.com/) [![Plasmo](https://img.shields.io/badge/Plasmo-3423A6?style=flat&logo=googlechrome&logoColor=white)](https://docs.plasmo.com/) [![React](https://img.shields.io/badge/React-18-20232A?style=flat&logo=react&logoColor=61DAFB)](https://react.dev/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/) [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

## Features

- Popup to bookmark the current tab with tags
- Full-page options UI as a mood-board gallery
- Local-only storage, no backend
- Import / export bookmarks as JSON
- Dark mode
- Toolbar icon flips when the current page is already saved

## Develop

```bash
bun install
bun run dev
```

Load the unpacked extension from:

```text
build/chrome-mv3-dev
```

Chrome → Extensions → Developer mode → Load unpacked

### Commands

| Command | Action |
| :--------------- | :-------------------------------------------------- |
| `bun run dev` | Plasmo dev server + HMR |
| `bun run build` | Production bundle → `build/chrome-mv3-prod` |
| `bun run package` | Zip the production build for store upload |

## Project layout

| Path | Role |
| :------------------ | :--------------------------------------------- |
| `src/popup.tsx` | Extension popup |
| `src/options.tsx` | Mood board (options page, open in tab) |
| `src/background.ts` | Service worker (DNR + toolbar icon) |
| `src/content.tsx` | Content script (page metadata for save) |
| `src/features/` | UI + storage helpers |
| `assets/` | Icons and static images |

## Permissions (why they exist)

| Permission | Why |
| :------------- | :---------------------------------------------------------------- |
| `storage` | Save bookmarks and tags locally |
| `tabs` | Active tab URL/title; update toolbar icon |
| `declarativeNetRequest` (+ host access) | Strip frame-blocking headers so previews can load in iframes |
| Host permissions | Page metadata / preview frames for saved URLs |

No remote server. Data stays in the browser unless you export it.

## Socials

- Website: [ardastroid.com](https://ardastroid.com)
- Email: [hello@ardastroid.com](mailto:hello@ardastroid.com)
- GitHub: [@ardzero](https://github.com/ardzero)

## License

MIT License

Copyright (c) 2026 Ard Astroid / Farhan Ashhab Nur

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
