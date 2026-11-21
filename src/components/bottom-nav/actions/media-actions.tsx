import { useStore } from "@nanostores/react";
import { TagFilterMenu } from "@/components/bottom-nav/actions/tags-menu";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";
import {
	$mediaFavouriteOnly,
	$mediaQuery,
	$mediaSelectedTags,
	clearMediaFilters,
	setMediaQuery,
	toggleMediaFavouriteOnly,
	toggleMediaTag,
} from "@/stores/media";

export function MediaActions() {
	const query = useStore($mediaQuery);
	const selectedTags = useStore($mediaSelectedTags);
	const favouriteOnly = useStore($mediaFavouriteOnly);

	return (
		<>
			<NavSearch
				value={query}
				onChange={setMediaQuery}
				placeholder="Search images & videos..."
			/>
			<TagFilterMenu
				itemsLabel="images and videos"
				selectedTags={selectedTags}
				favouriteOnly={favouriteOnly}
				clearIncludesFavourites
				onToggleTag={toggleMediaTag}
				onToggleFavouriteOnly={toggleMediaFavouriteOnly}
				onClear={clearMediaFilters}
			/>
		</>
	);
}
