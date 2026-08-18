import type { ComponentType } from "react";

export const PAGE_ICON_NAMES = ["layout-grid", "settings", "sparkles"] as const;

export type PageIconName = (typeof PAGE_ICON_NAMES)[number];

export type PageMetadata = {
	id: string;
	label: string;
	icon: PageIconName;
	order?: number;
	showInMenu?: boolean;
	default?: boolean;
	keepMounted?: boolean;
};

export type PageModule = {
	default: ComponentType;
	PageActions?: ComponentType;
	page: PageMetadata;
};
