/**
 * When the background worker syncs: at startup, a few seconds after the
 * library changes, and every few minutes to pick up other devices' changes.
 * Call `startSyncTriggers` once, synchronously, from the background entry so
 * the listeners exist when the worker wakes for an event.
 */
import { MEDIA_KEY } from "@/lib/media/items";
import { syncStatusItem } from "./settings";
import { runSync } from "./sync";

const ALARM_NAME = "moodmark-sync";
const PERIOD_MINUTES = 5;
const DEBOUNCE_MS = 5000;
const LIBRARY_KEYS = ["moodmark_bookmarks", "moodmark_tags", MEDIA_KEY];

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Runs a sync while connected. A failed silent sign-in (often just being
 * offline at startup) is retried too: the next success clears the
 * reconnect prompt by itself.
 */
const syncSoon = (delay = DEBOUNCE_MS) => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    void syncStatusItem.getValue().then(async ({ account }) => {
      if (!account) return;
      // The library changed during the round: try again after it settles.
      if ((await runSync()) === "retry") syncSoon();
    });
  }, delay);
};

export const startSyncTriggers = () => {
  void browser.alarms.get(ALARM_NAME).then((alarm) => {
    if (!alarm)
      void browser.alarms.create(ALARM_NAME, {
        periodInMinutes: PERIOD_MINUTES,
      });
  });
  browser.alarms.onAlarm.addListener(({ name }) => {
    if (name === ALARM_NAME) syncSoon(0);
  });
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && LIBRARY_KEYS.some((key) => key in changes))
      syncSoon();
  });
  browser.runtime.onStartup.addListener(() => syncSoon(0));
};
