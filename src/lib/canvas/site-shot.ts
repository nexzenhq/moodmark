import type { BoardLayout } from "@/stores/board";

/** Narrower than this, a site shows its mobile design. */
const MOBILE_SITE_WIDTH = 600;

/** Which of the board's screenshots stands in for a site this wide. */
export const siteShotLayout = (siteWidth: number): BoardLayout =>
  siteWidth < MOBILE_SITE_WIDTH ? "moodmark-cs-mobile" : "2grid";
