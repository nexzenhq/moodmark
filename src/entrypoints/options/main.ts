import { openMoodmarks } from "@/lib/open-moodmarks";

const status = document.querySelector("[role='status']");

const redirectToSettings = async () => {
  try {
    const current = await browser.tabs.getCurrent();
    await openMoodmarks("settings", { replaceTabId: current?.id });
    if (current?.id == null) window.close();
  } catch (error) {
    if (!status) return;
    status.textContent =
      error instanceof Error ? error.message : "Couldn't open settings.";
  }
};

void redirectToSettings();
