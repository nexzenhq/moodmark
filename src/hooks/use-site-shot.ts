import { useSyncExternalStore } from "react";
import { getSiteShot, subscribeSiteShots } from "@/lib/bookmarks/site-shots";
import type { BoardLayout } from "@/stores/board";

/** The stored screenshot to show for `url` in `layout`, if any. */
export const useSiteShot = (url: string, layout: BoardLayout) =>
  useSyncExternalStore(subscribeSiteShots, () => getSiteShot(url, layout));
