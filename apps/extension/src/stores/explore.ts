import { atom } from "nanostores";

export const $exploreQuery = atom("");

export const setExploreQuery = (query: string) => {
  $exploreQuery.set(query);
};
