import { storage } from "#imports";
import { DEFAULT_FONT_SEARCH_TEMPLATE } from "@/lib/analysis/font-links";
import { dedupeTags } from "@/lib/bookmarks/tags";

export type BackgroundHorizontalPosition = "left" | "center" | "right";
export type BackgroundVerticalPosition = "top" | "center" | "bottom";

export type BackgroundOptions = {
  horizontalPosition: BackgroundHorizontalPosition;
  verticalPosition: BackgroundVerticalPosition;
  blur: number;
  dim: number;
  saturation: number;
};

export type BackgroundPreferences = {
  lightImage: string;
  darkImage: string;
  lightOptions: BackgroundOptions;
  darkOptions: BackgroundOptions;
};

export const FONT_SEARCH_TEMPLATE_KEY = "moodmark_font_search_template";
const FONT_SEARCH_TEMPLATE_ITEM = `local:${FONT_SEARCH_TEMPLATE_KEY}` as const;

/** The web search for a non-Google font; `{name}` is the family. */
export const getFontSearchTemplate = async () =>
  (await storage.getItem<string>(FONT_SEARCH_TEMPLATE_ITEM)) ??
  DEFAULT_FONT_SEARCH_TEMPLATE;

export const setFontSearchTemplate = async (template: string) =>
  storage.setItem(FONT_SEARCH_TEMPLATE_ITEM, template);

export const watchFontSearchTemplate = (onChange: (template: string) => void) =>
  storage.watch<string>(FONT_SEARCH_TEMPLATE_ITEM, (value) =>
    onChange(value ?? DEFAULT_FONT_SEARCH_TEMPLATE),
  );

const GROUP_STACK_ITEM = "local:moodmark_group_stack" as const;

/** Whether the Stack section groups technologies by category. */
export const getGroupStack = async () =>
  (await storage.getItem<boolean>(GROUP_STACK_ITEM)) === true;

export const setGroupStack = async (group: boolean) =>
  storage.setItem(GROUP_STACK_ITEM, group);

export const watchGroupStack = (onChange: (group: boolean) => void) =>
  storage.watch<boolean>(GROUP_STACK_ITEM, (value) => onChange(value === true));

const BACKGROUND_ITEM = "local:moodmark_background" as const;
const DEFAULT_TAGS_ITEM = "local:moodmark_default_open_tags" as const;
const DEFAULT_FAVOURITE_ONLY_ITEM =
  "local:moodmark_default_favourite_only" as const;
export const BOARD_LIVE_KEY = "moodmark_board_live";
const BOARD_LIVE_ITEM = `local:${BOARD_LIVE_KEY}` as const;
/** Live iframes for every card, as before preview mode existed. */
export const DEFAULT_BOARD_LIVE = true;

export const DEFAULT_BACKGROUND: BackgroundPreferences = {
  lightImage: "",
  darkImage: "",
  lightOptions: {
    horizontalPosition: "center",
    verticalPosition: "center",
    blur: 0,
    dim: 0,
    saturation: 50,
  },
  darkOptions: {
    horizontalPosition: "center",
    verticalPosition: "center",
    blur: 0,
    dim: 0,
    saturation: 50,
  },
};

export const toBackgroundImageFilter = ({
  blur,
  saturation,
}: Pick<BackgroundOptions, "blur" | "saturation">) => {
  if (saturation === DEFAULT_BACKGROUND.lightOptions.saturation) {
    return `blur(${blur}px)`;
  }

  return `blur(${blur}px) saturate(${saturation / 50})`;
};

export const getBackgroundPreferences =
  async (): Promise<BackgroundPreferences> => {
    const stored =
      (await storage.getItem<
        Partial<BackgroundPreferences> &
          Partial<BackgroundOptions> & {
            position?: BackgroundVerticalPosition;
          }
      >(BACKGROUND_ITEM)) ?? {};

    const legacyOptions: BackgroundOptions = {
      horizontalPosition:
        stored.horizontalPosition ??
        DEFAULT_BACKGROUND.lightOptions.horizontalPosition,
      verticalPosition:
        stored.verticalPosition ??
        stored.position ??
        DEFAULT_BACKGROUND.lightOptions.verticalPosition,
      blur: stored.blur ?? DEFAULT_BACKGROUND.lightOptions.blur,
      dim: stored.dim ?? DEFAULT_BACKGROUND.lightOptions.dim,
      saturation:
        stored.saturation ?? DEFAULT_BACKGROUND.lightOptions.saturation,
    };

    return {
      lightImage: stored.lightImage ?? DEFAULT_BACKGROUND.lightImage,
      darkImage: stored.darkImage ?? DEFAULT_BACKGROUND.darkImage,
      lightOptions: {
        ...legacyOptions,
        ...stored.lightOptions,
        saturation: stored.lightOptions?.saturation ?? legacyOptions.saturation,
      },
      darkOptions: {
        ...legacyOptions,
        ...stored.darkOptions,
        saturation: stored.darkOptions?.saturation ?? legacyOptions.saturation,
      },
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
  storage.setItem(DEFAULT_TAGS_ITEM, dedupeTags(tags));

export const getDefaultFavouriteOnly = async (): Promise<boolean> =>
  (await storage.getItem<boolean>(DEFAULT_FAVOURITE_ONLY_ITEM)) ?? false;

export const setDefaultFavouriteOnly = async (favouriteOnly: boolean) =>
  storage.setItem(DEFAULT_FAVOURITE_ONLY_ITEM, favouriteOnly);

/** Whether the board shows live sites (true) or screenshots that go live on hover. */
export const getBoardLive = async (): Promise<boolean> =>
  (await storage.getItem<boolean>(BOARD_LIVE_ITEM)) ?? DEFAULT_BOARD_LIVE;

export const setBoardLivePreference = async (live: boolean) =>
  storage.setItem(BOARD_LIVE_ITEM, live);

const CANVAS_LIVE_ITEM = "local:moodmark_canvas_live" as const;

/** Whether the canvas loads visible sites live, up to its limit. */
export const getCanvasLive = async (): Promise<boolean> =>
  (await storage.getItem<boolean>(CANVAS_LIVE_ITEM)) === true;

export const setCanvasLivePreference = async (live: boolean) =>
  storage.setItem(CANVAS_LIVE_ITEM, live);

export type MediaSaveMode = "link" | "copy";
export const MEDIA_SAVE_MODE_KEY = "moodmark_media_save_mode";
const MEDIA_SAVE_MODE_ITEM = `local:${MEDIA_SAVE_MODE_KEY}` as const;
/** Saves keep only the link unless the user picks "Keep a copy". */
export const DEFAULT_MEDIA_SAVE_MODE: MediaSaveMode = "link";

/** The Settings default, also the save window's last choice. */
export const getMediaSaveMode = async (): Promise<MediaSaveMode> =>
  (await storage.getItem<MediaSaveMode>(MEDIA_SAVE_MODE_ITEM)) === "copy"
    ? "copy"
    : DEFAULT_MEDIA_SAVE_MODE;

export const setMediaSaveMode = async (mode: MediaSaveMode) =>
  storage.setItem(MEDIA_SAVE_MODE_ITEM, mode);

const MEDIA_DISPLAY_ITEM = "local:moodmark_media_display" as const;

/** The media board's eye menu choices, kept between visits. */
export const getMediaDisplayPreference = async () =>
  storage.getItem<Record<string, unknown>>(MEDIA_DISPLAY_ITEM);

export const setMediaDisplayPreference = async (
  display: Record<string, boolean>,
) => storage.setItem(MEDIA_DISPLAY_ITEM, display);

const BOARD_DISPLAY_ITEM = "local:moodmark_board_display" as const;

/** The Moodmarks board's eye menu card-part choices, kept between visits. */
export const getBoardDisplayPreference = async () =>
  storage.getItem<Record<string, unknown>>(BOARD_DISPLAY_ITEM);

export const setBoardDisplayPreference = async (
  display: Record<string, boolean>,
) => storage.setItem(BOARD_DISPLAY_ITEM, display);

const EDIT_PREVIEW_VIEWPORT_ITEM =
  "local:moodmark_edit_preview_viewport" as const;

/** The edit view's last preview size: a device, plus the Custom dimensions. */
export const getEditPreviewViewportPreference = async () =>
  storage.getItem<Record<string, unknown>>(EDIT_PREVIEW_VIEWPORT_ITEM);

export const setEditPreviewViewportPreference = async (
  viewport: Record<string, unknown>,
) => storage.setItem(EDIT_PREVIEW_VIEWPORT_ITEM, viewport);

const EDIT_PANEL_WIDTH_ITEM = "local:moodmark_edit_panel_width" as const;

/** The edit view's side panel width in px, as the user last dragged it. */
export const getEditPanelWidthPreference = async () =>
  storage.getItem<number>(EDIT_PANEL_WIDTH_ITEM);

export const setEditPanelWidthPreference = async (width: number) =>
  storage.setItem(EDIT_PANEL_WIDTH_ITEM, width);
