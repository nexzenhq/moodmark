import { atom } from "nanostores";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";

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
