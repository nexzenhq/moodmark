import { useStore } from "@nanostores/react";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";
import { $mediaQuery, setMediaQuery } from "@/stores/media";

export function MediaActions() {
	const query = useStore($mediaQuery);

	return (
		<NavSearch
			value={query}
			onChange={setMediaQuery}
			placeholder="Search images & videos..."
		/>
	);
}
