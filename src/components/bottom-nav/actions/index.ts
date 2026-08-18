import type { ComponentType } from "react";
import type { Page } from "@/lib/page";
import { BoardActions } from "./board-actions";
import { ExploreActions } from "./explore-actions";

export const PAGE_ACTIONS = {
	board: BoardActions,
	explore: ExploreActions,
	settings: () => null,
} satisfies Record<Page, ComponentType>;
