/**
 * Which sites on the canvas are live. Every live site is its own renderer
 * process, so at most `LIVE_SITE_LIMIT` are, whatever the Live toggle says. Players aren't
 * limited (`player-session.ts`).
 */
export const LIVE_SITE_LIMIT = 4;
/** A live site unloads once nothing has wanted it for this long. */
export const IDLE_UNLOAD_MS = 60_000;
/** Sooner when it is also out of view. */
export const OFFSCREEN_UNLOAD_MS = 30_000;

export type LiveSiteState = {
  id: string;
  visible: boolean;
  /** 0: not wanted. Higher wins a place when there are too many. */
  priority: number;
};

/** When each live site was last wanted. */
export type LiveSites = ReadonlyMap<string, number>;

export const LIVE_PRIORITY = {
  none: 0,
  toggle: 1,
  pinned: 2,
  hovered: 3,
  selected: 4,
  interactive: 5,
} as const;

/**
 * The next live sites. Wanted sites come first, by priority, then by which
 * are already live and most recently wanted. Places left over keep sites
 * warm that were wanted a moment ago.
 */
export const chooseLiveSites = (
  sites: readonly LiveSiteState[],
  current: LiveSites,
  now: number,
  limit = LIVE_SITE_LIMIT,
): Map<string, number> => {
  const candidates = sites.flatMap((site) => {
    const wantedAt = current.get(site.id);
    if (site.priority > LIVE_PRIORITY.none)
      return [{ ...site, live: wantedAt !== undefined, wantedAt: now }];
    const keepFor = site.visible ? IDLE_UNLOAD_MS : OFFSCREEN_UNLOAD_MS;
    if (wantedAt === undefined || now - wantedAt >= keepFor) return [];
    return [{ ...site, live: true, wantedAt }];
  });

  candidates.sort(
    (a, b) =>
      b.priority - a.priority ||
      Number(b.live) - Number(a.live) ||
      b.wantedAt - a.wantedAt,
  );
  return new Map(
    candidates.slice(0, limit).map(({ id, wantedAt }) => [id, wantedAt]),
  );
};
