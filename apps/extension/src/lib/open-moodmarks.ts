import { pageItem, persistPage, type Page } from "@/lib/page";

const moodmarksUrl = (page: Page) =>
  `${browser.runtime.getURL("/moodmarks.html")}#/${encodeURIComponent(page)}`;

const isMoodmarksTab = (tab: { url?: string }) => {
  if (!tab.url) return false;
  try {
    const tabUrl = new URL(tab.url);
    const target = new URL(browser.runtime.getURL("/moodmarks.html"));
    return (
      tabUrl.origin === target.origin && tabUrl.pathname === target.pathname
    );
  } catch {
    return false;
  }
};

type OpenMoodmarksOptions = {
  replaceTabId?: number;
};

export const openMoodmarks = async (
  page: Page,
  options?: OpenMoodmarksOptions,
) => {
  persistPage(page);
  await pageItem.setValue(page);

  const tabs = await browser.tabs.query({});
  const matches = tabs.filter(isMoodmarksTab);
  const currentWindow = await browser.windows.getCurrent();
  const existing =
    matches.find((tab) => tab.windowId === currentWindow.id) ?? matches[0];

  if (existing?.id != null) {
    await browser.tabs.update(existing.id, { active: true });
    if (existing.windowId != null) {
      await browser.windows.update(existing.windowId, { focused: true });
    }
    if (options?.replaceTabId != null && options.replaceTabId !== existing.id) {
      await browser.tabs.remove(options.replaceTabId);
    }
    return;
  }

  if (options?.replaceTabId != null) {
    await browser.tabs.update(options.replaceTabId, {
      url: moodmarksUrl(page),
      active: true,
    });
    return;
  }

  await browser.tabs.create({
    url: moodmarksUrl(page),
  });
};
