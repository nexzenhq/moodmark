// background.js
// import icon from "url:/assets/icon.png"
// import icon_marked from "url:/assets/icon_marked.png"

chrome.runtime.onInstalled.addListener(() => {
    // Set up rules to remove frame-blocking headers
    setupHeaderRemovalRules();
});

async function setupHeaderRemovalRules() {
    const extensionId = chrome.runtime.id

    // Remove any existing rules first
    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [1, 2]
    });

    // Add rules to remove X-Frame-Options and CSP headers ONLY for iframes initiated by the extension
    await chrome.declarativeNetRequest.updateDynamicRules({
        addRules: [
            {
                "id": 1,
                "priority": 1,
                "action": {
                    "type": "modifyHeaders",
                    "responseHeaders": [
                        {
                            "header": "X-Frame-Options",
                            "operation": "remove"
                        }
                    ]
                },
                "condition": {
                    "resourceTypes": ["sub_frame"],
                    "initiatorDomains": [extensionId]
                }
            },
            {
                "id": 2,
                "priority": 1,
                "action": {
                    "type": "modifyHeaders",
                    "responseHeaders": [
                        {
                            "header": "Content-Security-Policy",
                            "operation": "remove"
                        }
                    ]
                },
                "condition": {
                    "resourceTypes": ["sub_frame"],
                    "initiatorDomains": [extensionId]
                }
            }
        ] as any
    });
}

// does not works cause plasmo generates icons names with uniq hash on build time
// --- ICON UPDATE LOGIC ---
// async function updateExtensionIcon(tabId: number, url: string) {
//     const { moodmark_bookmarks } = await chrome.storage.local.get("moodmark_bookmarks");
//     const bookmarks = Array.isArray(moodmark_bookmarks) ? moodmark_bookmarks : [];
//     const isBookmarked = bookmarks.some((b: any) => b.url === url);
//     chrome.action.setIcon({
//         tabId,
//         path: isBookmarked
//             ? {
//                 "16": icon_marked,
//                 "32": icon_marked,
//                 "48": icon_marked,
//                 "128": icon_marked
//             }
//             : {
//                 "16": icon,
//                 "32": icon,
//                 "48": icon,
//                 "128": icon
//             }
//     });
// }

// chrome.tabs.onActivated.addListener(async ({ tabId }) => {
//     try {
//         const tab = await chrome.tabs.get(tabId);
//         if (tab.url) updateExtensionIcon(tabId, tab.url);
//     } catch (e) {
//         // Tab may not exist
//     }
// });

// chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
//     if (tab.active && changeInfo.url) {
//         updateExtensionIcon(tabId, changeInfo.url);
//     }
// });

// chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
//     if (tabs[0]?.id && tabs[0]?.url) {
//         updateExtensionIcon(tabs[0].id, tabs[0].url);
//     }
// });