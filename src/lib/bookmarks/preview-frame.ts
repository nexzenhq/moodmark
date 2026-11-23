/** The edit view's live preview iframe name; its content script looks for it. */
export const PREVIEW_FRAME_NAME = "moodmark-edit-preview";

/** A thin, semi-transparent page scrollbar for the previewed site. */
export const PREVIEW_FRAME_CSS = `:root:root {
	scrollbar-width: thin !important;
	scrollbar-color: rgba(209, 207, 192, 0.35) transparent !important;
}`;
