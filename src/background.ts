// background.js
chrome.runtime.onInstalled.addListener(() => {
    // Set up rules to remove frame-blocking headers
    setupHeaderRemovalRules();
});

async function setupHeaderRemovalRules() {
    // Remove any existing rules first
    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [1, 2]
    });

    // Add rules to remove X-Frame-Options and CSP headers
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
                    "resourceTypes": ["sub_frame"]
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
                    "resourceTypes": ["sub_frame"]
                }
            }
        ] as any
    });
}