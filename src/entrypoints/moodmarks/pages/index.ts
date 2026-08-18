import type { ComponentType } from "react";
import type { Page } from "@/lib/page";
import { BoardPage } from "./board";
import { ExplorePage } from "./explore";
import { SettingsPage } from "./settings";

export const PAGE_VIEWS = {
	board: BoardPage,
	explore: ExplorePage,
	settings: SettingsPage,
} satisfies Record<Page, ComponentType>;
