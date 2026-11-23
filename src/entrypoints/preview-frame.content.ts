import {
	PREVIEW_FRAME_CSS,
	PREVIEW_FRAME_NAME,
} from "@/lib/bookmarks/preview-frame";

/**
 * Styles the site shown in the edit view's live preview. Extension pages
 * can't inject into their own iframes without the webNavigation permission,
 * so this runs in every frame and returns at once unless it is that preview:
 * the named iframe, directly inside this extension's page.
 */
export default defineContentScript({
	matches: ["<all_urls>"],
	allFrames: true,
	runAt: "document_start",
	main() {
		if (window.top === window || window.name !== PREVIEW_FRAME_NAME) return;
		const extensionOrigin = new URL(browser.runtime.getURL("/")).origin;
		if (location.ancestorOrigins?.[0] !== extensionOrigin) return;

		const style = document.createElement("style");
		style.textContent = PREVIEW_FRAME_CSS;
		document.documentElement.append(style);
	},
});
