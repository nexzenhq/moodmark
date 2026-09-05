import { storage } from "#imports";

export type BackgroundHorizontalPosition = "left" | "center" | "right";
export type BackgroundVerticalPosition = "top" | "center" | "bottom";

export type BackgroundPreferences = {
	lightImage: string;
	darkImage: string;
	horizontalPosition: BackgroundHorizontalPosition;
	verticalPosition: BackgroundVerticalPosition;
	blur: number;
	dim: number;
};

const BACKGROUND_ITEM = "local:moodmark_background" as const;
const DEFAULT_TAGS_ITEM = "local:moodmark_default_open_tags" as const;

export const DEFAULT_BACKGROUND: BackgroundPreferences = {
	lightImage: "",
	darkImage: "",
	horizontalPosition: "center",
	verticalPosition: "center",
	blur: 0,
	dim: 0,
};

export const getBackgroundPreferences =
	async (): Promise<BackgroundPreferences> => {
		const stored =
			(await storage.getItem<
				Partial<BackgroundPreferences> & {
					position?: BackgroundVerticalPosition;
				}
			>(BACKGROUND_ITEM)) ?? {};

		return {
			...DEFAULT_BACKGROUND,
			...stored,
			verticalPosition:
				stored.verticalPosition ??
				stored.position ??
				DEFAULT_BACKGROUND.verticalPosition,
		};
	};

export const setBackgroundPreferences = async (
	preferences: BackgroundPreferences,
) => storage.setItem(BACKGROUND_ITEM, preferences);

export const resetBackgroundPreferences = async () =>
	storage.setItem(BACKGROUND_ITEM, DEFAULT_BACKGROUND);

export const getDefaultOpenTags = async (): Promise<string[]> =>
	(await storage.getItem<string[]>(DEFAULT_TAGS_ITEM)) ?? [];

export const setDefaultOpenTags = async (tags: string[]) =>
	storage.setItem(DEFAULT_TAGS_ITEM, [...new Set(tags)]);
