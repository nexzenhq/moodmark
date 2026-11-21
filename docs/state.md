# State

Moodmark has separate JavaScript environments for the popup, moodmarks tab, and background worker. They do not share React trees or in-memory Nanostores. This document covers state shared between components or extension entrypoints.

## Choosing a mechanism

| Mechanism                                                          | Use it when                                                                                | Do not use it when                                           | Existing state                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| React local state                                                  | A value belongs to one component or its immediate subtree                                  | Unrelated components or the bottom nav need the value        | Menu open/closed, temporary form state                                                     |
| [Nanostores atom](https://github.com/nanostores/nanostores#atoms)  | Components in the moodmarks document need the same live UI value                           | The popup, background worker, or another tab must receive it | `$page`, `$boardQuery`, `$boardView`, `$boardFavouriteOnly`, `$boardLive`, `$exploreQuery` |
| [WXT storage item](https://wxt.dev/storage#defining-storage-items) | State must survive reloads or cross extension entrypoints                                  | State is temporary UI state inside one document              | `pageItem`, bookmarks, tags, live toggle, theme persistence                                |
| Theme context + `localStorage`                                     | React needs theme state and the HTML boot script needs the cached value before React loads | General application state                                    | Dark/light theme                                                                           |

An atom can hold a string, boolean, array, object, or nested object. Prefer one atom per independently changing value. Use a map only when key-level subscriptions make the object a meaningful unit.

Read stores in React with [useStore](https://github.com/nanostores/react#readme). Keep mutations behind named functions next to the stores:

```ts
const query = useStore($boardQuery);
setBoardQuery("portfolio");
```

Do not use `$store.get()` to read reactive state during rendering. It does not subscribe the component. It is appropriate inside store actions, event handlers, tests, and synchronization code.

## Pages and the nav

- Capitalized `src/entrypoints/moodmarks/pages/**/*.tsx` files are discovered.
- Each page default-exports its body and exports `page` metadata. It may also export `PageActions` for its island-nav slot.
- `usePage()` exposes the active definition and switcher. `usePages()` exposes the sorted registry.
- For a control shared by both, add an atom and setter in `src/stores/`, write it from the action component, and subscribe from the page.
- Do not lift shared action state through `App` or wrap Nanostores in React context.

Pages marked `keepMounted` stay mounted and get `hidden` after their first visit. it does not mount in the background before that first visit. Other pages unmount when inactive. Page switching also updates `#/<page-id>` so reload and browser history work.

How to add a page or page actions: [pages.md](./pages.md)

## Non-obvious behavior and gotchas

### `startPageSync()` is required

`$page` is an in-memory atom in the moodmarks tab. The popup cannot set it directly because the popup has a separate JavaScript environment.

The flow is:

1. The popup calls `openMoodmarks(page)`.
2. `openMoodmarks` writes the requested page to the WXT `pageItem`.
3. `startPageSync()` subscribes to `pageItem.watch(...)`.
4. The watcher updates `$page` in the moodmarks tab.

`startPageSync()` is called once in `src/entrypoints/moodmarks/main.tsx`, before React renders. Do not move it into a component or call it during render. Its module-level guard prevents duplicate setup during the lifetime of that module. The listeners intentionally live for the lifetime of the moodmarks document.

The focus and visibility listeners deliberately re-read storage. Chrome can discard or suspend extension tabs, so relying only on a live watcher can leave a resumed tab stale. See [WXT storage watchers](https://wxt.dev/storage#watchers).

### `$page` and `pageItem` are different layers

- `$page` provides synchronous, reactive UI state inside the moodmarks document.
- `pageItem` persists the selected page and acts as the cross-entrypoint message bus.
- `localStorage` is the synchronous startup cache used to initialize `$page` without rendering the default page first.

### Nanostores do not cross extension boundaries

Importing the same atom in the popup and moodmarks entry creates one atom per JavaScript environment. Updates will not cross between them. Use WXT storage or extension messaging for popup, background, injected-script, and tab communication.

Two open moodmarks tabs also have separate atom instances. WXT storage changes can synchronize them.

### Board cards stay mounted

The future board previews are iframes. Unmounting a card destroys its browsing context and loading it again is expensive.

- Filtering changes the card shell's `hidden` state instead of removing cards from the React tree.
- `BoardCard` is memoized and reads no stores. `BoardGrid` subscribes once and passes each card its own `visible`, `selected`, `selectOpen`, and `layout`, so a keystroke or a checkbox re-renders only the cards whose props changed.
- `BoardCardPreview` is memoized and must not subscribe to query, filter, or view stores.
- Put the iframe inside `BoardCardPreview`.
- Do not give the iframe a `src` in JSX. `src/lib/bookmarks/preview-loader.ts` sets it once the card has stayed near the viewport, a few sites at a time, and never clears it. Each loaded site is its own renderer process, so sites the user only scrolls past must not load.
- Previews far from the viewport get `data-parked` on `.bookmark-iframe-frame`. They stay loaded but are not rendered. The parked heights in `iframe-styles.css` must match the iframe height plus its negative margins for every layout; change them together.
- The board keeps the previous `Bookmark` object for bookmarks a storage change did not touch (`reuseUnchangedBookmarks`), which is what lets the memoized cards skip work.
- Keep stable card IDs and React keys. Changing either remounts the preview.
- After its first visit, the board remains mounted when navigating to another moodmarks page. Opening Explore or Settings in a fresh moodmarks document does not mount the board.

Explore is a cheap list, so its unmatched rows may unmount normally.

### Theme is intentionally different

The moodmarks HTML reads theme from `localStorage` before the application bundle loads. This prevents a light first-paint flash. WXT storage is asynchronous and Nanostores do not exist before JavaScript loads, so neither can replace this startup cache by itself.
