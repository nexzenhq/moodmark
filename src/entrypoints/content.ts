import { extractPageMetadata } from "@/lib/bookmarks/extract-metadata"

export default defineContentScript({
  matches: ["<all_urls>"],
  main() {
    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type === "moodmark_extract_metadata") {
        sendResponse(extractPageMetadata())
      }
    })
  },
})