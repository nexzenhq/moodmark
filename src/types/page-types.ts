import type { ComponentType } from "react";

export const PAGE_ICON_NAMES = [
  "layout-grid",
  "images",
  "settings",
  "shapes",
  "sparkles",
] as const;

export type MoodmarkPageIconName = (typeof PAGE_ICON_NAMES)[number];

export type MoodmarkPageMetadata = {
  id: string;
  label: string;
  icon: MoodmarkPageIconName;
  order?: number;
  showInMenu?: boolean;
  default?: boolean;
  keepMounted?: boolean;
  /** "full": the page fills the window itself, with no padding or scrolling. */
  layout?: "scroll" | "full";
};

export type MoodmarkPageModule = {
  default: ComponentType;
  PageActions?: ComponentType;
  page: MoodmarkPageMetadata;
};
