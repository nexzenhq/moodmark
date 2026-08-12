import { getBookmarks } from "~features/bookmark-storage"

// Stable paths — copied via package.json web_accessible_resources (no Plasmo hash).
const ICON_DEFAULT_PATH = "assets/icon.png"
const ICON_MARKED_PATH = "assets/icon_marked.png"

// chrome.action.setIcon rejects oversized ImageData (our source PNGs are 512²).
const ICON_SIZES = [16, 32] as const

chrome.runtime.onInstalled.addListener(() => {
  setupHeaderRemovalRules()
  refreshActiveTabIcon()
})

async function setupHeaderRemovalRules() {
  const extensionId = chrome.runtime.id

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [1, 2]
  })

  await chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [
      {
        id: 1,
        priority: 1,
        action: {
          type: "modifyHeaders",
          responseHeaders: [
            {
              header: "X-Frame-Options",
              operation: "remove"
            }
          ]
        },
        condition: {
          resourceTypes: ["sub_frame"],
          initiatorDomains: [extensionId]
        }
      },
      {
        id: 2,
        priority: 1,
        action: {
          type: "modifyHeaders",
          responseHeaders: [
            {
              header: "Content-Security-Policy",
              operation: "remove"
            }
          ]
        },
        condition: {
          resourceTypes: ["sub_frame"],
          initiatorDomains: [extensionId]
        }
      }
    ] as chrome.declarativeNetRequest.Rule[]
  })
}

type IconImageDataSet = Record<number, ImageData>

async function loadIconImageDataSet(path: string): Promise<IconImageDataSet> {
  const res = await fetch(chrome.runtime.getURL(path))
  if (!res.ok) {
    throw new Error(`Failed to load icon ${path}: ${res.status}`)
  }
  const bitmap = await createImageBitmap(await res.blob())
  const set: IconImageDataSet = {}

  for (const size of ICON_SIZES) {
    const canvas = new OffscreenCanvas(size, size)
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("OffscreenCanvas 2d unavailable")
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(bitmap, 0, 0, size, size)
    set[size] = ctx.getImageData(0, 0, size, size)
  }

  bitmap.close()
  return set
}

let iconDefault: IconImageDataSet | null = null
let iconMarked: IconImageDataSet | null = null
let iconsLoading: Promise<void> | null = null

async function ensureIconsLoaded() {
  if (iconDefault && iconMarked) return
  if (!iconsLoading) {
    iconsLoading = (async () => {
      ;[iconDefault, iconMarked] = await Promise.all([
        loadIconImageDataSet(ICON_DEFAULT_PATH),
        loadIconImageDataSet(ICON_MARKED_PATH)
      ])
    })().finally(() => {
      iconsLoading = null
    })
  }
  await iconsLoading
}

function canTrackUrl(url?: string): url is string {
  return Boolean(
    url && (url.startsWith("http://") || url.startsWith("https://"))
  )
}

async function updateExtensionIcon(tabId: number, url: string) {
  await ensureIconsLoaded()
  if (!iconDefault || !iconMarked) return

  const isBookmarked =
    canTrackUrl(url) &&
    (await getBookmarks()).some((b) => b.url === url)

  await chrome.action.setIcon({
    tabId,
    imageData: isBookmarked ? iconMarked : iconDefault
  })
}

async function refreshActiveTabIcon() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  const tab = tabs[0]
  if (tab?.id != null && tab.url) {
    await updateExtensionIcon(tab.id, tab.url)
  }
}

async function refreshAllTabIcons() {
  const tabs = await chrome.tabs.query({})
  await Promise.all(
    tabs.map(async (tab) => {
      if (tab.id != null && tab.url) {
        try {
          await updateExtensionIcon(tab.id, tab.url)
        } catch {
          // Tab may have closed mid-update
        }
      }
    })
  )
}

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId)
    if (tab.url) await updateExtensionIcon(tabId, tab.url)
  } catch {
    // Tab may not exist
  }
})

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && changeInfo.url) {
    updateExtensionIcon(tabId, changeInfo.url)
  } else if (tab.active && changeInfo.status === "complete" && tab.url) {
    updateExtensionIcon(tabId, tab.url)
  }
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.moodmark_bookmarks) {
    refreshAllTabIcons()
  }
})

refreshActiveTabIcon()
