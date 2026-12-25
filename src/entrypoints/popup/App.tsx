import { useCallback, useEffect, useRef, useState } from "react";
import {
  FolderOpen,
  Grid2x2Check,
  Images,
  RotateCcw,
  Trash,
  Bookmark as BookmarkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PopupHeader } from "@/components/popup/popup-header";
import { PopupShell } from "@/components/popup/popup-shell";
import { TagPicker } from "@/components/popup/tag-picker";
import { sendAnalysisRequest } from "@/lib/analysis/messages";
import { extractPageMetadata } from "@/lib/bookmarks/extract-metadata";
import { isUsableFaviconUrl } from "@/lib/bookmarks/favicon";
import {
  addBookmark,
  getBookmarks,
  getTags,
  removeBookmark,
  updateBookmark,
} from "@/lib/bookmarks/storage";
import { openMoodmarks } from "@/lib/open-moodmarks";
import { cn } from "@/lib/utils";
import type { Bookmark, PageMetadata } from "@/types";

const EMPTY_META: PageMetadata = {
  title: "",
  description: "",
  ogImage: "",
  favicon: "",
};

const METADATA_TIMEOUT_MS = 1500;

const asString = (value: unknown) => (typeof value === "string" ? value : "");

// Injects the extractor into the tab on demand. Restricted pages (chrome://,
// the Web Store, file:// without access, PDFs) reject the injection; those
// fall back to empty metadata and the tab's own URL, title, and favicon.
const getPageMetadata = async (tabId: number): Promise<PageMetadata> => {
  let timer: number | undefined;
  try {
    const injection = browser.scripting.executeScript({
      target: { tabId },
      func: extractPageMetadata,
      injectImmediately: true,
    });
    const timeout = new Promise<undefined>((resolve) => {
      timer = window.setTimeout(resolve, METADATA_TIMEOUT_MS);
    });
    const results = await Promise.race([injection, timeout]);
    const result = results?.[0]?.result as Partial<PageMetadata> | undefined;
    if (!result || typeof result !== "object") return EMPTY_META;
    return {
      title: asString(result.title),
      description: asString(result.description),
      ogImage: asString(result.ogImage),
      favicon: asString(result.favicon),
    };
  } catch {
    return EMPTY_META;
  } finally {
    window.clearTimeout(timer);
  }
};

const sortedTagKey = (tags: string[]) => [...tags].sort().join(",");

const App = () => {
  const [allTags, setAllTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [favourite, setFavourite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<PageMetadata>(EMPTY_META);
  const [existingBookmark, setExistingBookmark] = useState<Bookmark | null>(
    null,
  );
  const [url, setUrl] = useState("");
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [totalBookmarks, setTotalBookmarks] = useState(0);
  const syncRequestRef = useRef(0);

  const tagsChanged = existingBookmark
    ? sortedTagKey(selectedTags) !== sortedTagKey(existingBookmark.tags) ||
      favourite !== existingBookmark.favourite
    : false;

  const refreshTags = useCallback(async () => {
    const tags = await getTags();
    setAllTags(tags);
    return tags;
  }, []);

  const syncBookmarkState = useCallback(async (currentUrl: string) => {
    const requestId = ++syncRequestRef.current;
    const bookmarks = await getBookmarks();
    if (requestId !== syncRequestRef.current) return;

    setTotalBookmarks(bookmarks.length);
    const found = bookmarks.find((b) => b.url === currentUrl);
    if (found) {
      setExistingBookmark(found);
      setSelectedTags(found.tags);
      setFavourite(found.favourite);
      return;
    }
    setExistingBookmark(null);
    setFavourite(false);
  }, []);

  const reportError = useCallback((message: string, cause: unknown) => {
    console.error(message, cause);
    setError(message);
  }, []);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the active tab, tags and bookmarks on open
  useEffect(() => {
    const loadPopup = async () => {
      try {
        const tabPromise = browser.tabs.query({
          active: true,
          currentWindow: true,
        });
        const tagsPromise = getTags();
        const bookmarksPromise = getBookmarks();
        const [tab] = await tabPromise;
        const metadataPromise =
          tab?.id != null ? getPageMetadata(tab.id) : EMPTY_META;
        const [tags, bookmarks, pageMeta] = await Promise.all([
          tagsPromise,
          bookmarksPromise,
          metadataPromise,
        ]);
        const currentUrl = tab?.url ?? "";
        const metadata: PageMetadata = {
          ...pageMeta,
          title: pageMeta.title || tab?.title || "",
          favicon: isUsableFaviconUrl(pageMeta.favicon)
            ? pageMeta.favicon
            : isUsableFaviconUrl(tab?.favIconUrl)
              ? tab.favIconUrl
              : "",
        };
        const found = bookmarks.find((bookmark) => bookmark.url === currentUrl);

        setUrl(currentUrl);
        setActiveTabId(tab?.id ?? null);
        setAllTags(tags);
        setTotalBookmarks(bookmarks.length);
        setExistingBookmark(found ?? null);
        setSelectedTags(found?.tags ?? []);
        setFavourite(found?.favourite ?? false);
        setMeta(metadata);
      } catch (cause) {
        reportError("Could not load your Moodmark data.", cause);
      } finally {
        setReady(true);
      }
    };

    void loadPopup();
  }, [reportError]);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- refreshes tags when the popup window regains focus
  useEffect(() => {
    const handleFocus = () => {
      void refreshTags().catch((cause) =>
        reportError("Could not refresh tags.", cause),
      );
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [refreshTags, reportError]);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- follows tag and bookmark storage changes
  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: Browser.storage.StorageChange },
      area: string,
    ) => {
      if (area !== "local") return;
      if (changes.moodmark_tags) {
        void refreshTags().catch((cause) =>
          reportError("Could not refresh tags.", cause),
        );
      }
      if (changes.moodmark_bookmarks && url) {
        void syncBookmarkState(url).catch((cause) =>
          reportError("Could not refresh bookmarks.", cause),
        );
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => browser.storage.onChanged.removeListener(handleStorageChange);
  }, [refreshTags, reportError, syncBookmarkState, url]);

  const handleBookmark = async () => {
    setLoading(true);
    setError(null);
    try {
      const bookmark: Bookmark = {
        id: url,
        url,
        title: meta.title,
        description: meta.description,
        tags: selectedTags,
        ogImage: meta.ogImage,
        favicon: meta.favicon,
        createdAt: Date.now(),
        favourite,
      };
      await addBookmark(bookmark);
      // The background reads the live page while it is open; the popup
      // may close before it finishes, so this isn't awaited.
      if (activeTabId !== null) {
        void sendAnalysisRequest({
          type: "analysis:run-tab",
          bookmarkId: bookmark.id,
          tabId: activeTabId,
        });
      }
      await syncBookmarkState(url);
    } catch (cause) {
      reportError("Could not save this bookmark.", cause);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!existingBookmark) return;
    setLoading(true);
    setError(null);
    try {
      await updateBookmark(existingBookmark.id, {
        tags: selectedTags,
        favourite,
      });
      setExistingBookmark((bookmark) =>
        bookmark ? { ...bookmark, tags: selectedTags, favourite } : null,
      );
    } catch (cause) {
      reportError("Could not update this bookmark.", cause);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!existingBookmark) return;
    setLoading(true);
    setError(null);
    try {
      await removeBookmark(existingBookmark.id);
      await syncBookmarkState(url);
      setSelectedTags([]);
      setFavourite(false);
    } catch (cause) {
      reportError("Could not delete this bookmark.", cause);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PopupShell>
      <PopupHeader count={totalBookmarks} marked={Boolean(existingBookmark)} />

      <TagPicker
        allTags={allTags}
        refreshTags={refreshTags}
        selectedTags={selectedTags}
        onSelectedTagsChange={setSelectedTags}
        favourite={favourite}
        onFavouriteChange={setFavourite}
        showFavourite={ready}
        onError={reportError}
      />

      {error ? (
        <p className="mb-4 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mb-5.5 flex gap-1">
        {existingBookmark ? (
          <>
            <Button
              className={cn(
                "flex-1",
                !tagsChanged &&
                  "pointer-events-none bg-emerald-800 text-emerald-500 dark:bg-emerald-600/25 dark:text-emerald-500/80",
              )}
              variant={tagsChanged ? "default" : "secondary"}
              onClick={() => void handleUpdate()}
              disabled={loading || !tagsChanged}
              size="lg"
              title={
                tagsChanged
                  ? "Save tag and favourite changes"
                  : "This page is already saved"
              }
            >
              {tagsChanged ? (
                <>
                  <RotateCcw data-icon="inline-start" />
                  Update
                </>
              ) : (
                <>
                  <Grid2x2Check data-icon="inline-start" />
                  Moodmarked!
                </>
              )}
            </Button>
            <Button
              size="lg"
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={loading}
              aria-label="Delete bookmark"
              title="Delete this Moodmark"
            >
              <Trash />
            </Button>
          </>
        ) : (
          <Button
            className="flex-1"
            onClick={() => void handleBookmark()}
            disabled={loading || !url}
            size="lg"
            title="Save this page with the selected tags"
          >
            {loading ? (
              "Saving..."
            ) : (
              <>
                <BookmarkIcon data-icon="inline-start" />
                Moodmark it
              </>
            )}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Button
          variant="popupSecondary"
          size="lg"
          onClick={() => void openMoodmarks("board")}
          title="Browse all your saved pages"
        >
          <FolderOpen data-icon="inline-start" />
          Open Moodmarks
        </Button>
        <Button
          variant="popupSecondary"
          size="lg"
          onClick={() => void openMoodmarks("media")}
          title="Browse saved images and videos"
        >
          <Images data-icon="inline-start" />
          Open Imgs & Videos
        </Button>
      </div>
    </PopupShell>
  );
};

export default App;
