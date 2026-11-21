import type { ComponentType } from "react";

export const PAGE_ICON_NAMES = [
	"layout-grid",
	"images",
	"settings",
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
};

export type MoodmarkPageModule = {
	default: ComponentType;
	PageActions?: ComponentType;
	page: MoodmarkPageMetadata;
};
