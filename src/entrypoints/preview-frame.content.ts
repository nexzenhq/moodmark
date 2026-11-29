import {
	FRAME_ANALYZE_ACK,
	FRAME_ANALYZE_RESULT,
	isFrameAnalyzeRequest,
	sendAnalysisRequest,
	type FrameAnalyzeReply,
} from "@/lib/analysis/messages";
import {
	PREVIEW_FRAME_CSS,
	PREVIEW_FRAME_NAME,
} from "@/lib/bookmarks/preview-frame";

/**
 * Styles the site shown in the edit view's live preview, and passes its
 * design analysis requests to the background. Extension pages can't inject
 * into their own iframes without the webNavigation permission, so this runs
 * in every frame and returns at once unless it is that preview: the named
 * iframe, directly inside this extension's page.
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

		const reply = (message: FrameAnalyzeReply) =>
			window.parent.postMessage(message, extensionOrigin);

		// Only the edit view can ask: the site's own scripts can't fake the
		// parent window or the extension's origin.
		window.addEventListener("message", (event) => {
			if (event.source !== window.parent || event.origin !== extensionOrigin)
				return;
			if (!isFrameAnalyzeRequest(event.data)) return;
			const { requestId, bookmarkId } = event.data;
			reply({ type: FRAME_ANALYZE_ACK, requestId });
			void sendAnalysisRequest({
				type: "analysis:run-frame",
				bookmarkId,
			}).then((response) =>
				reply({ type: FRAME_ANALYZE_RESULT, requestId, response }),
			);
		});
	},
});
