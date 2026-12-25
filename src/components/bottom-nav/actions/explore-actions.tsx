import { useStore } from "@nanostores/react";
import { $exploreQuery, setExploreQuery } from "@/stores/explore";
import { NavSearch } from "../base/nav-search";

export function ExploreActions() {
  const query = useStore($exploreQuery);

  return (
    <NavSearch
      value={query}
      onChange={setExploreQuery}
      placeholder="Search inspirations..."
      className="w-52 flex-none"
    />
  );
}
