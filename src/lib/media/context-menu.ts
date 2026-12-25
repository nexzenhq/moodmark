/**
 * The "Save to Moodmark" context menu on images and videos. Runs in the
 * background worker: reads what it can about the clicked element, leaves a
 * draft for the save window, and opens it.
 */
import { putMediaBlob } from "./blobs";
import { saveMediaDraft, type MediaDraft } from "./drafts";
import { dataUrlToBlob, MAX_STORED_BYTES } from "./encode";
import { inspectMediaElement, type InspectedMedia } from "./inspect-element";
import { allowMediaOrigin } from "./referer-rules";

export const SAVE_MEDIA_MENU_ID = "moodmark-save-media";

/** The popup's size, plus the window frame. */
const SAVE_WINDOW_WIDTH = 360;
const SAVE_WINDOW_HEIGHT = 720;
const INSPECT_TIMEOUT_MS = 3000;

/** Menus persist in Chrome but not in every browser; recreate them. */
export const createMediaContextMenu = async () => {
  await browser.contextMenus.removeAll();
  browser.contextMenus.create({
    id: SAVE_MEDIA_MENU_ID,
    title: "Save to Moodmark",
    contexts: ["image", "video"],
  });
};

const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

const EMPTY_INSPECTION: InspectedMedia = {
  title: "",
  posterUrl: "",
  width: 0,
  height: 0,
  dataUrl: "",
};

/** Restricted pages (the Web Store, PDFs) refuse injection; that's fine. */
const inspect = async (
  tabId: number,
  frameId: number,
  srcUrl: string,
  kind: "image" | "video",
): Promise<InspectedMedia> => {
  let timer: number | undefined;
  try {
    const injection = browser.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      func: inspectMediaElement,
      args: [srcUrl, kind, MAX_STORED_BYTES],
    });
    const timeout = new Promise<undefined>((resolve) => {
      timer = self.setTimeout(resolve, INSPECT_TIMEOUT_MS);
    });
    const results = await Promise.race([injection, timeout]);
    return (
      (results?.[0]?.result as InspectedMedia | undefined) ?? EMPTY_INSPECTION
    );
  } catch {
    return EMPTY_INSPECTION;
  } finally {
    self.clearTimeout(timer);
  }
};

const buildDraft = async (
  info: Browser.contextMenus.OnClickData,
  tab: Browser.tabs.Tab | undefined,
): Promise<MediaDraft> => {
  const id = crypto.randomUUID();
  const kind = info.mediaType === "video" ? "video" : "image";
  const srcUrl = info.srcUrl ?? "";
  const inspected =
    tab?.id != null && srcUrl
      ? await inspect(tab.id, info.frameId ?? 0, srcUrl, kind)
      : EMPTY_INSPECTION;

  const draft: MediaDraft = {
    id,
    kind,
    url: "",
    pageUrl: info.pageUrl || tab?.url || undefined,
    title: inspected.title,
    width: inspected.width || undefined,
    height: inspected.height || undefined,
    hasBytes: false,
  };

  if (kind === "video") {
    // Videos are always links. A blob: (stream) source can't be opened
    // outside its page, so it falls back to the poster and the page.
    draft.posterUrl = isWebUrl(inspected.posterUrl)
      ? inspected.posterUrl
      : undefined;
    if (isWebUrl(srcUrl)) draft.url = srcUrl;
    else
      draft.note =
        "This video streams inside its page, so Moodmark saves its poster and a link to the page.";
    return draft;
  }

  if (isWebUrl(srcUrl)) {
    draft.url = srcUrl;
    return draft;
  }

  const dataUrl = srcUrl.startsWith("data:") ? srcUrl : inspected.dataUrl;
  if (!dataUrl) {
    draft.note =
      "This image only exists inside its page and couldn't be read. Try saving it again.";
    return draft;
  }
  const blob = await dataUrlToBlob(dataUrl);
  if (blob.size > MAX_STORED_BYTES) {
    draft.note = "This image is over 10 MB, so it can't be stored.";
    return draft;
  }
  await putMediaBlob(id, blob);
  draft.hasBytes = true;
  return draft;
};

const openSaveWindow = async (
  id: string,
  tab: Browser.tabs.Tab | undefined,
) => {
  const url = browser.runtime.getURL(
    `/save-media.html?media=${encodeURIComponent(id)}`,
  );
  // Near the top right of the window the image is in, like the popup.
  const parent =
    tab?.windowId != null
      ? await browser.windows.get(tab.windowId).catch(() => undefined)
      : undefined;
  const position =
    parent?.left != null && parent.top != null && parent.width != null
      ? {
          left: Math.max(
            0,
            parent.left + parent.width - SAVE_WINDOW_WIDTH - 16,
          ),
          top: parent.top + 72,
        }
      : {};

  await browser.windows.create({
    url,
    type: "popup",
    width: SAVE_WINDOW_WIDTH,
    height: SAVE_WINDOW_HEIGHT,
    focused: true,
    ...position,
  });
};

export const handleMediaMenuClick = async (
  info: Browser.contextMenus.OnClickData,
  tab: Browser.tabs.Tab | undefined,
) => {
  if (info.menuItemId !== SAVE_MEDIA_MENU_ID) return;
  const draft = await buildDraft(info, tab);
  // The save window previews (and may fetch) the file before it is saved.
  await Promise.all([
    saveMediaDraft(draft),
    allowMediaOrigin(draft.url),
    draft.posterUrl ? allowMediaOrigin(draft.posterUrl) : undefined,
  ]);
  await openSaveWindow(draft.id, tab);
};
