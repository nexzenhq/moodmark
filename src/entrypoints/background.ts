import {
  isAnalysisRequest,
  type AnalysisRequest,
  type AnalysisResponse,
} from "@/lib/analysis/messages";
import {
  analyzeFrame,
  analyzeInBackgroundTab,
  analyzeTab,
  analyzeVisitedTab,
} from "@/lib/analysis/run";
import { getBookmarks } from "@/lib/bookmarks/storage";
import {
  createMediaContextMenu,
  handleMediaMenuClick,
} from "@/lib/media/context-menu";
import { MEDIA_KEY, getMediaItems } from "@/lib/media/items";
import { mediaOrigins, syncMediaRefererRules } from "@/lib/media/referer-rules";
import { startSyncTriggers } from "@/lib/sync/triggers";

export default defineBackground(() => {
  startSyncTriggers();

  const ICON_DEFAULT_PATH = "/icon.png" as const;
  const ICON_MARKED_PATH = "/icon_marked.png" as const;
  const ICON_SIZES = [16, 32] as const;

  type IconImageDataSet = Record<number, ImageData>;

  let iconDefault: IconImageDataSet | null = null;
  let iconMarked: IconImageDataSet | null = null;
  let iconsLoading: Promise<void> | null = null;

  const setupHeaderRemovalRules = async () => {
    // Requests name the extension by host: its id in Chrome, but a UUID that
    // differs per install in Firefox.
    const extensionHost = new URL(browser.runtime.getURL("/")).host;

    // One call, so the rules are swapped atomically and never briefly absent.
    await browser.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [1, 2, 3],
      addRules: [
        {
          id: 1,
          priority: 1,
          action: {
            type: "modifyHeaders",
            responseHeaders: [
              {
                header: "X-Frame-Options",
                operation: "remove",
              },
            ],
          },
          condition: {
            resourceTypes: ["sub_frame"],
            initiatorDomains: [extensionHost],
          },
        },
        {
          id: 2,
          priority: 1,
          action: {
            type: "modifyHeaders",
            responseHeaders: [
              {
                header: "Content-Security-Policy",
                operation: "remove",
              },
            ],
          },
          condition: {
            resourceTypes: ["sub_frame"],
            initiatorDomains: [extensionHost],
          },
        },
        // YouTube's player refuses pages that send no Referer (error 153),
        // and extension pages never do. Its own address is refused too; this
        // one is nobody's, and the same for every user.
        {
          id: 3,
          priority: 1,
          action: {
            type: "modifyHeaders",
            requestHeaders: [
              {
                header: "Referer",
                operation: "set",
                value: "https://browser-extension.invalid/",
              },
            ],
          },
          condition: {
            urlFilter: "|https://www.youtube.com/embed/",
            resourceTypes: ["sub_frame"],
            initiatorDomains: [extensionHost],
          },
        },
      ],
    });
  };

  // Saved media is shown from many sites; each origin gets a rule that sets
  // its own Referer so hotlink protection lets the board load it.
  let syncedMediaOrigins: string | null = null;

  const setupMediaRefererRules = async () => {
    const items = await getMediaItems();
    const key = mediaOrigins(items).join(" ");
    if (key === syncedMediaOrigins) return;
    await syncMediaRefererRules(items);
    syncedMediaOrigins = key;
  };

  // One sync at a time: overlapping updates would add the same rule ids.
  let mediaRuleSync = Promise.resolve();

  const trySetupMediaRefererRules = () => {
    mediaRuleSync = mediaRuleSync
      .then(setupMediaRefererRules)
      .catch((cause) =>
        console.error("Could not update media referer rules.", cause),
      );
  };

  const loadIconImageDataSet = async (
    path: typeof ICON_DEFAULT_PATH | typeof ICON_MARKED_PATH,
  ): Promise<IconImageDataSet> => {
    const res = await fetch(browser.runtime.getURL(path));
    if (!res.ok) {
      throw new Error(`Failed to load icon ${path}: ${res.status}`);
    }
    const bitmap = await createImageBitmap(await res.blob());
    const set: IconImageDataSet = {};

    for (const size of ICON_SIZES) {
      const canvas = new OffscreenCanvas(size, size);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("OffscreenCanvas 2d unavailable");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(bitmap, 0, 0, size, size);
      set[size] = ctx.getImageData(0, 0, size, size);
    }

    bitmap.close();
    return set;
  };

  const ensureIconsLoaded = async () => {
    if (iconDefault && iconMarked) return;
    if (!iconsLoading) {
      iconsLoading = (async () => {
        [iconDefault, iconMarked] = await Promise.all([
          loadIconImageDataSet(ICON_DEFAULT_PATH),
          loadIconImageDataSet(ICON_MARKED_PATH),
        ]);
      })().finally(() => {
        iconsLoading = null;
      });
    }
    await iconsLoading;
  };

  const canTrackUrl = (url?: string): url is string =>
    Boolean(url && (url.startsWith("http://") || url.startsWith("https://")));

  // Icon updates run on every tab switch and navigation, and once per open
  // tab after a library change, so the saved URLs are read from storage once
  // and reused until the bookmarks change.
  let bookmarkedUrls: Promise<Set<string>> | null = null;

  const getBookmarkedUrls = () => {
    if (bookmarkedUrls) return bookmarkedUrls;

    const pending = getBookmarks().then(
      (bookmarks) => new Set(bookmarks.map((bookmark) => bookmark.url)),
    );
    bookmarkedUrls = pending;
    pending.catch(() => {
      if (bookmarkedUrls === pending) bookmarkedUrls = null;
    });
    return pending;
  };

  const updateExtensionIcon = async (tabId: number, url: string) => {
    await ensureIconsLoaded();
    if (!iconDefault || !iconMarked) return;

    const isBookmarked =
      canTrackUrl(url) && (await getBookmarkedUrls()).has(url);

    await browser.action.setIcon({
      tabId,
      imageData: isBookmarked ? iconMarked : iconDefault,
    });
  };

  /** Tabs can close mid-update; that must not surface as an unhandled rejection. */
  const tryUpdateExtensionIcon = async (tabId: number, url: string) => {
    try {
      await updateExtensionIcon(tabId, url);
    } catch {
      // Tab may have closed mid-update
    }
  };

  const refreshActiveTabIcon = async () => {
    try {
      const tabs = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      const tab = tabs[0];
      if (tab?.id != null && tab.url) {
        await tryUpdateExtensionIcon(tab.id, tab.url);
      }
    } catch {
      // No window yet, e.g. while the browser is starting
    }
  };

  const refreshAllTabIcons = async () => {
    const tabs = await browser.tabs.query({});
    await Promise.all(
      tabs.map(async (tab) => {
        if (tab.id != null && tab.url) {
          await tryUpdateExtensionIcon(tab.id, tab.url);
        }
      }),
    );
  };

  browser.runtime.onInstalled.addListener(() => {
    void setupHeaderRemovalRules();
    void refreshActiveTabIcon();
    void createMediaContextMenu();
    trySetupMediaRefererRules();
  });

  browser.runtime.onStartup.addListener(() => {
    void createMediaContextMenu();
    trySetupMediaRefererRules();
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    void handleMediaMenuClick(info, tab).catch((cause) =>
      console.error("Could not open the save window.", cause),
    );
  });

  // The handler catches its own errors, so the ignored promise is safe.
  // oxlint-disable-next-line typescript/no-misused-promises
  browser.tabs.onActivated.addListener(async ({ tabId }) => {
    try {
      const tab = await browser.tabs.get(tabId);
      if (tab.url) await updateExtensionIcon(tabId, tab.url);
    } catch {
      // Tab may not exist
    }
  });

  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (tab.active && changeInfo.url) {
      void tryUpdateExtensionIcon(tabId, changeInfo.url);
    } else if (tab.active && changeInfo.status === "complete" && tab.url) {
      void tryUpdateExtensionIcon(tabId, tab.url);
    }
    if (changeInfo.status === "complete" && canTrackUrl(tab.url)) {
      void tryAnalyzeVisitedTab(tabId, tab.url);
    }
  });

  // A bookmarked page the user browses to refreshes its own stale analysis.
  const tryAnalyzeVisitedTab = async (tabId: number, url: string) => {
    try {
      if (!(await getBookmarkedUrls()).has(url)) return;
      await analyzeVisitedTab(tabId, url);
    } catch (cause) {
      console.warn("Could not analyse the visited page.", cause);
    }
  };

  const extensionOrigin = new URL(browser.runtime.getURL("/")).origin;
  const isFromExtensionPage = (url?: string) =>
    Boolean(url && new URL(url).origin === extensionOrigin);

  const runAnalysisRequest = async (
    request: AnalysisRequest,
    sender: Browser.runtime.MessageSender,
  ): Promise<AnalysisResponse> => {
    if (request.type === "analysis:run-frame") {
      // Only the edit preview's content script: a frame inside a moodmarks tab.
      const tabId = sender.tab?.id;
      const frameId = sender.frameId;
      if (
        tabId === undefined ||
        frameId === undefined ||
        frameId === 0 ||
        !isFromExtensionPage(sender.tab?.url)
      ) {
        return { ok: false, error: "Not the edit preview." };
      }
      await analyzeFrame(request.bookmarkId, tabId, frameId);
      return { ok: true };
    }
    if (!isFromExtensionPage(sender.url)) {
      return { ok: false, error: "Not a Moodmark page." };
    }
    if (request.type === "analysis:run-tab") {
      await analyzeTab(request.bookmarkId, request.tabId);
    } else {
      await analyzeInBackgroundTab(request.bookmarkId);
    }
    return { ok: true };
  };

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!isAnalysisRequest(message) || sender.id !== browser.runtime.id) {
      return undefined;
    }
    void runAnalysisRequest(message, sender)
      .catch((cause): AnalysisResponse => ({
        ok: false,
        error: cause instanceof Error ? cause.message : String(cause),
      }))
      .then(sendResponse);
    // Keeps the channel open for the async response.
    return true;
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes[MEDIA_KEY]) trySetupMediaRefererRules();
    if (!changes.moodmark_bookmarks) return;
    bookmarkedUrls = null;
    void refreshAllTabIcons();
  });

  void refreshActiveTabIcon();
});
