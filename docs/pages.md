# Pages

Capitalized files in `src/entrypoints/moodmarks/pages/` are auto-discovered. No registry edit.

Each page must:

- default-export the page body
- export `page` metadata
- use a unique `id`

Optional: export `PageActions` for the island-nav slot.

## Add a page

1. Create `src/entrypoints/moodmarks/pages/Ideas.tsx` (filename must start with a capital letter).
2. Export `page` and default-export the component.

```ts
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
	id: "ideas",
	label: "Ideas",
	icon: "sparkles",
	order: 40,
} satisfies MoodmarkPageMetadata;

const IdeasPage = () => <div>...</div>;

export default IdeasPage;
```

| Field         | Required | Notes                                                                |
| ------------- | -------- | -------------------------------------------------------------------- |
| `id`          | yes      | Unique. Becomes `#/<id>`.                                            |
| `label`       | yes      | Menu label.                                                          |
| `icon`        | yes      | Must exist in `PAGE_ICON_NAMES` in `src/types/page-types.ts`.        |
| `order`       | no       | Menu sort. Lower first. Default `0`.                                 |
| `default`     | no       | Startup page. Only one page may set this.                            |
| `keepMounted` | no       | Keep mounted after first visit. Use only if unmounting is expensive. |
| `showInMenu`  | no       | Defaults to `true`.                                                  |
| `layout`      | no       | `"full"` fills the window, with no padding or scrolling.             |

A new icon name also needs a mapping in `PAGE_ICONS` in `src/components/bottom-nav/page-menu.tsx`.

## Add actions for a page

Nav actions and the page body live in different components. Shared values go in a Nanostore.

If the page has no nav controls, omit `PageActions`.

### 1. Add the store

Create `src/stores/[page].ts`. One atom per independently changing value. Export named setters next to the atoms. Use `$store.get()` only inside those setters, never while rendering.

```ts
import { atom } from "nanostores";

export const $ideasQuery = atom("");

export const setIdeasQuery = (query: string) => {
  $ideasQuery.set(query);
};
```

Use a Nanostore when the action and page both need the live value. Keep it local React state if only the action uses it.

### 2. Add the action component

Create `src/components/bottom-nav/actions/ideas-actions.tsx`. Subscribe with `useStore`, write with the setter. Reuse `NavSearch`, `NavButton`, and `NavRadioGroup` from `src/components/bottom-nav/base/`.

```ts
import { useStore } from "@nanostores/react";
import { $ideasQuery, setIdeasQuery } from "@/stores/ideas";
import { NavSearch } from "../base/nav-search";

export function IdeasActions() {
	const query = useStore($ideasQuery);

	return (
		<NavSearch
			value={query}
			onChange={setIdeasQuery}
			placeholder="Search ideas..."
		/>
	);
}
```

### 3. Attach it to the page

Export `PageActions` from the page file. Subscribe in the page body.

```ts
import { useStore } from "@nanostores/react";
import { IdeasActions } from "@/components/bottom-nav/actions/ideas-actions";
import { $ideasQuery } from "@/stores/ideas";

export const PageActions = IdeasActions;

const IdeasPage = () => {
	const query = useStore($ideasQuery);
	return <div>{query || "All ideas"}</div>;
};

export default IdeasPage;
```

Add more values the same way: another atom + setter in the store file, write from the action, read from the page. See `src/stores/board.ts` for multiple values.
