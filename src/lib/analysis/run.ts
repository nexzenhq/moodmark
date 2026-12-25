/**
 * Runs analyses in the background worker: injects the collectors into a tab
 * or frame, matches the stack, builds the design sections and saves them.
 */
import { getBookmarks } from "@/lib/bookmarks/storage";
import type { Bookmark } from "@/types";
import { buildDesign } from "./build-design";
import {
  collectPageGlobals,
  type DomQuery,
  type DomResult,
  type GlobalsResult,
} from "./collect-globals";
import { collectPageData, type RawPageData } from "./collect-page";
import { getAnalysis, isAnalysisStale, saveAnalysis } from "./storage";
import {
  buildGlobalsQuery,
  matchTechnologies,
  resolveTechnologies,
  type TechMeta,
  type TechPatterns,
} from "./tech-detect";
import type { AnalysisSource, DesignAnalysis } from "./types";

const HEADER_TIMEOUT_MS = 5000;
const TAB_LOAD_TIMEOUT_MS = 30_000;
/** Time for a loaded page to finish its intro animations. */
const SETTLE_MS = 1500;
/** A page the user browses to is read once it has been open this long. */
const VISIT_SETTLE_MS = 2000;

type TechData = {
  patterns: Record<string, TechPatterns>;
  meta: TechMeta;
  query: { jsPaths: string[]; domQueries: DomQuery[] };
};

let techData: Promise<TechData> | null = null;

/** The stack data is ~2.3MB: read it once per worker, only when needed. */
const loadTechData = () => {
  if (techData) return techData;
  const loading = (async (): Promise<TechData> => {
    const [patterns, meta] = await Promise.all([
      fetch(browser.runtime.getURL("/analysis/tech-patterns.json")).then(
        (response) => response.json() as Promise<Record<string, TechPatterns>>,
      ),
      fetch(browser.runtime.getURL("/analysis/tech-meta.json")).then(
        (response) => response.json() as Promise<TechMeta>,
      ),
    ]);
    return { patterns, meta, query: buildGlobalsQuery(patterns) };
  })();
  techData = loading;
  loading.catch(() => {
    if (techData === loading) techData = null;
  });
  return loading;
};

/** Response headers for the stack's header patterns. The body is never read. */
const fetchHeaders = async (url: string): Promise<Record<string, string>> => {
  if (!/^https?:\/\//.test(url)) return {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEADER_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal,
    });
    const headers: Record<string, string> = {};
    response.headers.forEach((value, name) => {
      headers[name.toLowerCase()] = value.slice(0, 500);
    });
    return headers;
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
};

const asStringList = (value: unknown, max: number): string[] =>
  Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string")
        .slice(0, max)
        .map((item) => item.slice(0, 300))
    : [];

/**
 * The page-context result comes from code next to the page's own scripts,
 * which can tamper with it: keep only the keys asked for, as short strings.
 */
const sanitizeGlobals = (
  value: unknown,
  query: TechData["query"],
): GlobalsResult => {
  const result: GlobalsResult = { js: {}, dom: {} };
  if (!value || typeof value !== "object") return result;
  const { js, dom } = value as { js?: unknown; dom?: unknown };

  if (js && typeof js === "object") {
    const record = js as Record<string, unknown>;
    for (const path of query.jsPaths) {
      const item = record[path];
      if (typeof item === "string") result.js[path] = item.slice(0, 300);
    }
  }
  if (dom && typeof dom === "object") {
    const record = dom as Record<string, unknown>;
    for (const { selector, attributes, properties } of query.domQueries) {
      const item = record[selector];
      if (!item || typeof item !== "object") continue;
      const entry = item as Record<string, unknown>;
      const attributeValues = (entry.attributes ?? {}) as Record<
        string,
        unknown
      >;
      const propertyValues = (entry.properties ?? {}) as Record<
        string,
        unknown
      >;
      const clean: DomResult = {
        attributes: {},
        properties: {},
        text: asStringList(entry.text, 5),
      };
      for (const name of attributes) {
        const values = asStringList(attributeValues[name], 5);
        if (values.length > 0) clean.attributes[name] = values;
      }
      for (const name of properties) {
        const values = asStringList(propertyValues[name], 5);
        if (values.length > 0) clean.properties[name] = values;
      }
      result.dom[selector] = clean;
    }
  }
  return result;
};

const hostKey = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

const findBookmark = async (bookmarkId: string) => {
  const bookmarks = await getBookmarks();
  const bookmark = bookmarks.find((item) => item.id === bookmarkId);
  if (!bookmark) throw new Error("This bookmark no longer exists.");
  return { bookmark, bookmarks };
};

type AnalysisTarget = {
  bookmarkId: string;
  tabId: number;
  /** A frame inside the tab; the top frame when omitted. */
  frameId?: number;
  source: AnalysisSource;
};

const analyzeTarget = async ({
  bookmarkId,
  tabId,
  frameId,
  source,
}: AnalysisTarget): Promise<DesignAnalysis> => {
  const { bookmark } = await findBookmark(bookmarkId);
  const target = { tabId, frameIds: [frameId ?? 0] };
  const data = await loadTechData();

  const [pageResults, globalsResults] = await Promise.all([
    browser.scripting.executeScript({ target, func: collectPageData }),
    // The page can block or break its own context; the design still counts.
    browser.scripting
      .executeScript({
        target,
        world: "MAIN",
        func: collectPageGlobals,
        args: [data.query.jsPaths, data.query.domQueries],
      })
      .catch(() => null),
  ]);
  const raw = pageResults?.[0]?.result as RawPageData | undefined;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.colors)) {
    throw new Error("Could not read this page.");
  }
  // The preview or tab may have navigated to another site since.
  if (hostKey(raw.pageUrl) !== hostKey(bookmark.url)) {
    throw new Error("The page moved to another site before it was read.");
  }

  const globals = sanitizeGlobals(globalsResults?.[0]?.result, data.query);
  const headers = await fetchHeaders(raw.pageUrl);
  const hits = matchTechnologies(data.patterns, {
    ...raw.signals,
    headers,
    js: globals.js,
    dom: globals.dom,
  });

  const analysis: DesignAnalysis = {
    version: 1,
    bookmarkId,
    url: bookmark.url,
    pageUrl: raw.pageUrl,
    analyzedAt: Date.now(),
    source,
    ...buildDesign(raw),
    stack: resolveTechnologies(hits, data.patterns, data.meta),
  };

  // The library may have changed while the page was read.
  await saveAnalysis(
    analysis,
    async () => new Set((await getBookmarks()).map((item) => item.id)),
  );
  return analysis;
};

/** One analysis per bookmark at a time; a second request joins the first. */
const inFlight = new Map<string, Promise<DesignAnalysis>>();

const runOnce = (
  bookmarkId: string,
  task: () => Promise<DesignAnalysis>,
): Promise<DesignAnalysis> => {
  const running = inFlight.get(bookmarkId);
  if (running) return running;
  const next = task().finally(() => inFlight.delete(bookmarkId));
  inFlight.set(bookmarkId, next);
  return next;
};

export const analyzeTab = (bookmarkId: string, tabId: number) =>
  runOnce(bookmarkId, () =>
    analyzeTarget({ bookmarkId, tabId, source: "tab" }),
  );

export const analyzeFrame = (
  bookmarkId: string,
  tabId: number,
  frameId: number,
) =>
  runOnce(bookmarkId, () =>
    analyzeTarget({ bookmarkId, tabId, frameId, source: "preview" }),
  );

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolves when the tab has loaded, or after the timeout either way. */
const waitForTabLoad = (tabId: number) =>
  new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      browser.tabs.onUpdated.removeListener(handleUpdated);
      resolve();
    };
    const handleUpdated = (
      updatedId: number,
      changeInfo: { status?: string },
    ) => {
      if (updatedId === tabId && changeInfo.status === "complete") finish();
    };
    const timer = setTimeout(finish, TAB_LOAD_TIMEOUT_MS);
    browser.tabs.onUpdated.addListener(handleUpdated);
    void browser.tabs
      .get(tabId)
      .then((tab) => {
        if (tab.status === "complete") finish();
      })
      .catch(finish);
  });

/** Loads the bookmark in a muted, inactive tab, reads it, then closes it. */
export const analyzeInBackgroundTab = (bookmarkId: string) =>
  runOnce(bookmarkId, async () => {
    const { bookmark } = await findBookmark(bookmarkId);
    const tab = await browser.tabs.create({ url: bookmark.url, active: false });
    const tabId = tab.id;
    if (tabId === undefined) throw new Error("Could not open the page.");
    try {
      await browser.tabs.update(tabId, { muted: true }).catch(() => undefined);
      await waitForTabLoad(tabId);
      await sleep(SETTLE_MS);
      return await analyzeTarget({
        bookmarkId,
        tabId,
        source: "background-tab",
      });
    } finally {
      await browser.tabs.remove(tabId).catch(() => undefined);
    }
  });

/**
 * A bookmarked page the user browsed to: re-read it if its analysis is
 * missing or stale, once the page has settled and is still there.
 */
export const analyzeVisitedTab = async (tabId: number, url: string) => {
  const bookmark: Bookmark | undefined = (await getBookmarks()).find(
    (item) => item.url === url,
  );
  if (!bookmark || inFlight.has(bookmark.id)) return;
  if (!isAnalysisStale(await getAnalysis(bookmark.id), bookmark.url)) return;

  await sleep(VISIT_SETTLE_MS);
  const tab = await browser.tabs.get(tabId).catch(() => null);
  if (tab?.url !== url || tab.status !== "complete") return;
  await analyzeTab(bookmark.id, tabId);
};
