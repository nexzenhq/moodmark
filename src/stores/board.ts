import { atom } from "nanostores";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";
import {
  DEFAULT_BOARD_LIVE,
  getBoardDisplayPreference,
  setBoardDisplayPreference,
  setBoardLivePreference,
} from "@/lib/preferences";
import { createPersistedDisplay, toggleDisplayOption } from "@/stores/display";
import { $selectMenuOpen } from "@/stores/nav";

export const BOARD_LAYOUTS = [
  "2grid",
  "moodmark-cs-threeColumn",
  "moodmark-cs-long",
  "moodmark-cs-fullscreen",
  "moodmark-cs-mobile",
] as const;
export type BoardLayout = (typeof BOARD_LAYOUTS)[number];

export const $boardQuery = atom("");
export const $boardLayout = atom<BoardLayout>("2grid");
export const $boardSelectedTags = atom<string[]>([]);
export const $boardFavouriteOnly = atom(false);
export const $boardSelectedIds = atom<string[]>([]);
export const $boardVisibleIds = atom<string[]>([]);
/** Live sites in every card, or screenshots that load the site on hover. */
export const $boardLive = atom(DEFAULT_BOARD_LIVE);

/** Which parts of each moodmark card the board shows. */
export type BoardDisplay = {
  title: boolean;
  link: boolean;
  buttons: boolean;
  tags: boolean;
};
export type BoardDisplayKey = keyof BoardDisplay;

const DEFAULT_BOARD_DISPLAY: BoardDisplay = {
  title: true,
  link: true,
  buttons: true,
  tags: true,
};

export const $boardDisplay = createPersistedDisplay<BoardDisplay>({
  defaults: DEFAULT_BOARD_DISPLAY,
  load: getBoardDisplayPreference,
  save: setBoardDisplayPreference,
});

export const toggleBoardDisplay = (key: BoardDisplayKey) => {
  toggleDisplayOption($boardDisplay, key);
};

/** Set false to leave Favourites on when Clear All runs. */
export const CLEAR_ALL_INCLUDES_FAVOURITES = true;

export const setBoardQuery = (query: string) => {
  $boardQuery.set(query);
};
export const setBoardLayout = (layout: BoardLayout) => {
  $boardLayout.set(layout);
};
/** Applies a stored value, e.g. on load or when another tab changes it. */
export const syncBoardLive = (live: boolean) => {
  $boardLive.set(live);
};
/** Changes the mode and saves it as the preference. */
export const setBoardLive = (live: boolean) => {
  $boardLive.set(live);
  void setBoardLivePreference(live);
};
export const toggleBoardTag = (tag: string) => {
  const current = $boardSelectedTags.get();
  $boardSelectedTags.set(
    current.includes(tag)
      ? current.filter((item) => item !== tag)
      : [...current, tag],
  );
};
export const setBoardSelectedTags = (tags: string[]) => {
  $boardSelectedTags.set([...new Set(tags)]);
};
export const setBoardFavouriteOnly = (favouriteOnly: boolean) => {
  $boardFavouriteOnly.set(favouriteOnly);
};
export const toggleBoardFavouriteOnly = () => {
  $boardFavouriteOnly.set(!$boardFavouriteOnly.get());
};
export const clearBoardFilters = () => {
  $boardSelectedTags.set([]);
  if (CLEAR_ALL_INCLUDES_FAVOURITES) $boardFavouriteOnly.set(false);
};
export const pruneBoardSelectedTags = (available: string[]) => {
  const current = $boardSelectedTags.get();
  const next = keepKnownTagFilters(current, available);
  if (next.length !== current.length) $boardSelectedTags.set(next);
};

const sameIds = (left: string[], right: string[]) =>
  left.length === right.length &&
  left.every((id, index) => id === right[index]);

export const setBoardVisibleIds = (ids: string[]) => {
  if (sameIds($boardVisibleIds.get(), ids)) return;
  $boardVisibleIds.set(ids);
};

export const setBoardSelectedIds = (ids: string[]) => {
  $boardSelectedIds.set(ids);
};

export const setBoardSelectedId = (id: string, selected: boolean) => {
  const current = $boardSelectedIds.get();
  const isSelected = current.includes(id);
  if (selected === isSelected) return;
  $boardSelectedIds.set(
    selected ? [...current, id] : current.filter((item) => item !== id),
  );
};

export const pruneBoardSelectedIds = (available: string[]) => {
  const current = $boardSelectedIds.get();
  const allowed = new Set(available);
  const next = current.filter((id) => allowed.has(id));
  if (next.length !== current.length) $boardSelectedIds.set(next);
};

export const toggleBoardSelectAll = () => {
  const visible = $boardVisibleIds.get();
  const selected = $boardSelectedIds.get();
  const allSelected =
    visible.length > 0 &&
    selected.length === visible.length &&
    visible.every((id) => selected.includes(id));
  $boardSelectedIds.set(allSelected ? [] : [...visible]);
};

$selectMenuOpen.listen((open) => {
  if (!open) $boardSelectedIds.set([]);
});
