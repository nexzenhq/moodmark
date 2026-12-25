/**
 * Hotlink protection often refuses image requests whose Referer isn't the
 * site itself, and extension pages send none. These rules set `Referer` to
 * the file's own origin on image, media and fetch requests made by the
 * extension, so saved media shows on the board and "Keep a copy" can fetch.
 *
 * A rule's header value is fixed, so there is one rule per origin:
 * - dynamic rules for every origin on the board, kept in sync by the
 *   background worker (`syncMediaRefererRules`);
 * - a session rule added on demand just before a page loads a link that
 *   isn't saved yet (`allowMediaOrigin`).
 */
import type { MediaItem } from "@/types";

/** Ids 1–999 belong to the other dynamic rules in `background.ts`. */
const FIRST_RULE_ID = 1000;
/** Chrome allows 5,000 header-modifying dynamic rules; leave room. */
const MAX_ORIGINS = 4000;
const SESSION_RULE_ID_SPAN = 1_000_000;

type Rule = Browser.declarativeNetRequest.Rule;

const originOf = (url?: string) => {
  if (!url || !/^https?:\/\//i.test(url)) return undefined;
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
};

/**
 * The extension's own host as request initiators report it: the id in
 * Chrome, the per-install UUID in Firefox.
 */
const extensionHost = () => new URL(browser.runtime.getURL("/")).host;

const refererRule = (id: number, origin: string): Rule => ({
  id,
  priority: 1,
  action: {
    type: "modifyHeaders",
    requestHeaders: [
      { header: "Referer", operation: "set", value: `${origin}/` },
    ],
  },
  condition: {
    urlFilter: `|${origin}/`,
    resourceTypes: ["image", "media", "xmlhttprequest"],
    initiatorDomains: [extensionHost()],
  },
});

export const mediaOrigins = (items: readonly MediaItem[]) => {
  const origins = new Set<string>();
  for (const item of items) {
    for (const url of [item.url, item.posterUrl]) {
      const origin = originOf(url);
      if (origin) origins.add(origin);
    }
  }
  return [...origins].slice(0, MAX_ORIGINS);
};

/** Replaces the dynamic referer rules with one per origin on the board. */
export const syncMediaRefererRules = async (items: readonly MediaItem[]) => {
  const existing = await browser.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing
    .map((rule) => rule.id)
    .filter((id) => id >= FIRST_RULE_ID);
  const addRules = mediaOrigins(items).map((origin, index) =>
    refererRule(FIRST_RULE_ID + index, origin),
  );
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules,
  });
};

/** A stable id per origin, so adding the same origin twice is a no-op. */
const sessionRuleId = (origin: string) => {
  let hash = 0;
  for (const char of origin) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return FIRST_RULE_ID + (Math.abs(hash) % SESSION_RULE_ID_SPAN);
};

/**
 * Adds a rule for the link's origin until the browser closes. Call before
 * loading or fetching a link that may not be saved yet. Never throws: the
 * load is simply tried without it.
 */
export const allowMediaOrigin = async (url: string) => {
  const origin = originOf(url);
  if (!origin) return;
  try {
    const id = sessionRuleId(origin);
    await browser.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [id],
      addRules: [refererRule(id, origin)],
    });
  } catch (cause) {
    console.warn("Could not add a referer rule.", cause);
  }
};
