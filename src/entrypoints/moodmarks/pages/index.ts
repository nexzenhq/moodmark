import type { ComponentType } from "react";
import type { Page } from "@/lib/page";
import MoodmarksPage from "./Moodmarks";
import ExplorePage from "./Explore";
import SettingsPage from "./Settings";

export const PAGE_VIEWS = {
	board: MoodmarksPage,
	explore: ExplorePage,
	settings: SettingsPage,
} satisfies Record<Page, ComponentType>;
