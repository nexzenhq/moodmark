export const removeDuplicates = (arr1: string[], arr2: string[]) => [
  ...new Set([...arr1, ...arr2]),
];

/**
 * Runs `setup` on every page the ClientRouter shows, and the cleanup it
 * returns before the next page swaps in. A page `<script>` only runs once per
 * visit, so observers and listeners that touch page elements go through here.
 * The listener outlives the page that added it: `setup` must bail when its
 * elements are missing.
 */
export const onPageLoad = (setup: () => (() => void) | void) => {
  let cleanup: (() => void) | void;
  document.addEventListener("astro:page-load", () => {
    cleanup?.();
    cleanup = setup();
  });
  document.addEventListener("astro:before-swap", () => {
    cleanup?.();
    cleanup = undefined;
  });
};
