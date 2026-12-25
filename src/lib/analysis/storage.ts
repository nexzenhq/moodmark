/**
 * Saved design analyses, one per bookmark, under their own key: the board
 * reads bookmarks on every change and never needs this much bigger data.
 *
 * Deleting a bookmark leaves its analysis, so undo brings both back; the
 * next save prunes analyses whose bookmark is gone. Clearing the library
 * clears bookmarks first, then waits on this lock to clear analyses, so a
 * save in progress finishes before the clear and nothing survives it.
 */
import { storage } from "#imports";
import type { DesignAnalysis } from "./types";

export const ANALYSES_KEY = "moodmark_analyses";
const ANALYSES_ITEM = `local:${ANALYSES_KEY}` as const;
/** Only analysis writes queue here, so they never wait on library edits. */
const ANALYSIS_LOCK_NAME = "moodmark-analysis-write";
/** An analysis older than this is redone. */
export const ANALYSIS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

let pendingWrite: Promise<unknown> = Promise.resolve();

const withAnalysisLock = <T>(task: () => Promise<T>): Promise<T> => {
  const locks = globalThis.navigator?.locks;
  if (locks) return locks.request(ANALYSIS_LOCK_NAME, task) as Promise<T>;
  const result = pendingWrite.then(task, task);
  pendingWrite = result.catch(() => undefined);
  return result;
};

export type AnalysisMap = Record<string, DesignAnalysis>;

const asAnalysisMap = (value: unknown): AnalysisMap =>
  value && typeof value === "object" ? (value as AnalysisMap) : {};

export const getAnalysisMap = async (): Promise<AnalysisMap> =>
  asAnalysisMap(await storage.getItem<AnalysisMap>(ANALYSES_ITEM));

/** Calls `onChange` with every saved change, from any extension context. */
export const watchAnalyses = (onChange: (analyses: AnalysisMap) => void) =>
  storage.watch<AnalysisMap>(ANALYSES_ITEM, (value) =>
    onChange(asAnalysisMap(value)),
  );

export const getAnalysis = async (
  bookmarkId: string,
): Promise<DesignAnalysis | null> =>
  (await getAnalysisMap())[bookmarkId] ?? null;

/**
 * Saves an analysis and drops those of bookmarks that no longer exist.
 * The library is read inside the lock, so an analysis that finishes after
 * its bookmark was deleted (or the library cleared) is not saved.
 */
export const saveAnalysis = (
  analysis: DesignAnalysis,
  readBookmarkIds: () => Promise<ReadonlySet<string>>,
): Promise<void> =>
  withAnalysisLock(async () => {
    const bookmarkIds = await readBookmarkIds();
    if (!bookmarkIds.has(analysis.bookmarkId)) return;
    const current = await getAnalysisMap();
    const next: AnalysisMap = {};
    for (const [id, entry] of Object.entries(current)) {
      if (bookmarkIds.has(id)) next[id] = entry;
    }
    next[analysis.bookmarkId] = analysis;
    await storage.setItem(ANALYSES_ITEM, next);
  });

export const clearAnalyses = (): Promise<void> =>
  withAnalysisLock(() => storage.setItem(ANALYSES_ITEM, {}));

/** Missing, made for a different URL, or older than 30 days. */
export const isAnalysisStale = (
  analysis: DesignAnalysis | null,
  bookmarkUrl: string,
  now = Date.now(),
): boolean =>
  !analysis ||
  analysis.version !== 1 ||
  analysis.url !== bookmarkUrl ||
  now - analysis.analyzedAt > ANALYSIS_MAX_AGE_MS;
