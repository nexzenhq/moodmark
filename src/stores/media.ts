import { atom, map } from "nanostores";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";
import {
	getMediaDisplayPreference,
	setMediaDisplayPreference,
} from "@/lib/preferences";
import { $selectMenuOpen } from "@/stores/nav";

export const $mediaQuery = atom("");
export const $mediaSelectedTags = atom<string[]>([]);
export const $mediaFavouriteOnly = atom(false);

export const setMediaQuery = (query: string) => {
	$mediaQuery.set(query);
};

export const toggleMediaTag = (tag: string) => {
	const current = $mediaSelectedTags.get();
	$mediaSelectedTags.set(
		current.includes(tag)
			? current.filter((item) => item !== tag)
			: [...current, tag],
	);
};

export const toggleMediaFavouriteOnly = () => {
	$mediaFavouriteOnly.set(!$mediaFavouriteOnly.get());
};

/** Clear All turns Favourites off too, like the Moodmarks board. */
export const clearMediaFilters = () => {
	$mediaSelectedTags.set([]);
	$mediaFavouriteOnly.set(false);
};

/** Drops filters for tags that were renamed or deleted. */
export const pruneMediaSelectedTags = (available: string[]) => {
	const current = $mediaSelectedTags.get();
	const next = keepKnownTagFilters(current, available);
	if (next.length !== current.length) $mediaSelectedTags.set(next);
};

export const MEDIA_COLUMN_COUNTS = [3, 4, 5] as const;
export type MediaColumnCount = (typeof MEDIA_COLUMN_COUNTS)[number];
export const $mediaColumns = atom<MediaColumnCount>(4);

export const setMediaColumns = (columns: MediaColumnCount) => {
	$mediaColumns.set(columns);
};

/** Selection for the bulk select menu; cleared when the menu closes. */
export const $mediaSelectedIds = atom<string[]>([]);
/** Items the board shows after filters, for Select All. */
export const $mediaVisibleIds = atom<string[]>([]);

const sameIds = (left: string[], right: string[]) =>
	left.length === right.length &&
	left.every((id, index) => id === right[index]);

export const setMediaVisibleIds = (ids: string[]) => {
	if (sameIds($mediaVisibleIds.get(), ids)) return;
	$mediaVisibleIds.set(ids);
};

export const setMediaSelectedIds = (ids: string[]) => {
	$mediaSelectedIds.set(ids);
};

export const setMediaSelectedId = (id: string, selected: boolean) => {
	const current = $mediaSelectedIds.get();
	if (selected === current.includes(id)) return;
	$mediaSelectedIds.set(
		selected ? [...current, id] : current.filter((item) => item !== id),
	);
};

export const pruneMediaSelectedIds = (available: string[]) => {
	const current = $mediaSelectedIds.get();
	const allowed = new Set(available);
	const next = current.filter((id) => allowed.has(id));
	if (next.length !== current.length) $mediaSelectedIds.set(next);
};

export const toggleMediaSelectAll = () => {
	const visible = $mediaVisibleIds.get();
	const selected = $mediaSelectedIds.get();
	const allSelected =
		visible.length > 0 &&
		selected.length === visible.length &&
		visible.every((id) => selected.includes(id));
	$mediaSelectedIds.set(allSelected ? [] : [...visible]);
};

$selectMenuOpen.listen((open) => {
	if (!open) $mediaSelectedIds.set([]);
});

/** What the board shows: which kinds of media, and which card parts. */
export type MediaDisplay = {
	images: boolean;
	videos: boolean;
	title: boolean;
	link: boolean;
	buttons: boolean;
	tags: boolean;
};
export type MediaDisplayKey = keyof MediaDisplay;

const DEFAULT_MEDIA_DISPLAY: MediaDisplay = {
	images: true,
	videos: true,
	title: true,
	link: true,
	buttons: true,
	tags: true,
};

/** One map: the options are read and shown together, as one unit. */
export const $mediaDisplay = map<MediaDisplay>(DEFAULT_MEDIA_DISPLAY);

// The choices persist between visits. A toggle made before the saved
// choices load wins over them; every change after that is saved.
let mediaDisplayLoaded = false;
void getMediaDisplayPreference()
	.then((saved) => {
		if (mediaDisplayLoaded || !saved) return;
		const next = { ...DEFAULT_MEDIA_DISPLAY };
		for (const key of Object.keys(next) as MediaDisplayKey[])
			if (typeof saved[key] === "boolean") next[key] = saved[key];
		$mediaDisplay.set(next);
	})
	.catch((cause) => console.error("Could not load display options.", cause))
	.finally(() => {
		mediaDisplayLoaded = true;
	});
$mediaDisplay.listen((display) => {
	if (!mediaDisplayLoaded) mediaDisplayLoaded = true;
	void setMediaDisplayPreference(display).catch((cause) =>
		console.error("Could not save display options.", cause),
	);
});

export const toggleMediaDisplay = (key: MediaDisplayKey) => {
	$mediaDisplay.setKey(key, !$mediaDisplay.get()[key]);
};

export const setMediaDisplay = (key: MediaDisplayKey, shown: boolean) => {
	$mediaDisplay.setKey(key, shown);
};
