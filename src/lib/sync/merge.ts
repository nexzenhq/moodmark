/**
 * Pure merge rules for sync. Each device diffs its library against the last
 * synced copy (the "base") to stamp what it changed, then every device's
 * records merge by last write wins. No storage or network here, so it is
 * all covered by `merge.test.ts`.
 */
import type {
	LocalLibrary,
	SyncCollection,
	SyncData,
	SyncRecord,
	SyncRegister,
} from "./types";

const sortKeys = (value: unknown): unknown => {
	if (Array.isArray(value)) return value.map(sortKeys);
	if (!value || typeof value !== "object") return value;
	return Object.fromEntries(
		Object.entries(value)
			.filter(([, entry]) => entry !== undefined)
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
			.map(([key, entry]) => [key, sortKeys(entry)]),
	);
};

/** JSON with sorted keys and no `undefined` fields, for comparing values. */
export const stableStringify = (value: unknown) =>
	JSON.stringify(sortKeys(value));

export const sameValue = (a: unknown, b: unknown) =>
	stableStringify(a) === stableStringify(b);

/**
 * This device's records: new or edited items get `now`, items gone since the
 * base become tombstones, and untouched ones keep their base stamp.
 */
export const stampCollection = <T extends { id: string }>(
	base: SyncCollection<T>,
	items: readonly T[],
	now: number,
): SyncCollection<T> => {
	const next: SyncCollection<T> = {};
	for (const item of items) {
		const previous = base[item.id];
		next[item.id] =
			previous && !previous.deleted && sameValue(previous.value, item)
				? previous
				: { updatedAt: now, value: item };
	}
	for (const [id, record] of Object.entries(base)) {
		if (id in next) continue;
		next[id] = record.deleted ? record : { updatedAt: now, deleted: true };
	}
	return next;
};

export const stampRegister = <T>(
	base: SyncRegister<T> | undefined,
	value: T,
	now: number,
): SyncRegister<T> =>
	base && sameValue(base.value, value) ? base : { updatedAt: now, value };

/**
 * Stamps the whole library. On a first sync (no base) the tag list is
 * stamped 0, so a device joining with default tags does not overwrite the
 * order and names other devices already agreed on; its own tags are still
 * kept, because the engine adds every tag in use back to the list.
 */
export const stampLibrary = (
	base: SyncData | null,
	local: LocalLibrary,
	now: number,
): SyncData => ({
	bookmarks: stampCollection(base?.bookmarks ?? {}, local.bookmarks, now),
	media: stampCollection(base?.media ?? {}, local.media, now),
	tags: stampRegister(base?.tags, local.tags, base ? now : 0),
});

/**
 * The later of two versions. Ties are broken by content, so every device
 * picks the same winner whatever order it reads the states in.
 */
const newer = <R extends { updatedAt: number }>(a: R, b: R): R => {
	if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
	return stableStringify(a) >= stableStringify(b) ? a : b;
};

export const mergeCollections = <T>(
	collections: readonly SyncCollection<T>[],
): SyncCollection<T> => {
	const merged: SyncCollection<T> = {};
	for (const collection of collections) {
		for (const [id, record] of Object.entries(collection)) {
			const current = merged[id];
			merged[id] = current ? newer<SyncRecord<T>>(current, record) : record;
		}
	}
	return merged;
};

export const mergeData = (states: readonly SyncData[]): SyncData => {
	const [first, ...rest] = states;
	if (!first) throw new Error("Nothing to merge.");
	return {
		bookmarks: mergeCollections(states.map(({ bookmarks }) => bookmarks)),
		media: mergeCollections(states.map(({ media }) => media)),
		tags: rest.reduce((tags, state) => newer(tags, state.tags), first.tags),
	};
};

const pruneCollection = <T>(
	collection: SyncCollection<T>,
	cutoff: number,
): SyncCollection<T> =>
	Object.fromEntries(
		Object.entries(collection).filter(
			([, record]) => !record.deleted || record.updatedAt >= cutoff,
		),
	);

/** Drops tombstones older than `cutoff`; every device has seen them by then. */
export const pruneTombstones = (data: SyncData, cutoff: number): SyncData => ({
	...data,
	bookmarks: pruneCollection(data.bookmarks, cutoff),
	media: pruneCollection(data.media, cutoff),
});

/** The live values of a collection, without tombstones. */
export const liveValues = <T>(collection: SyncCollection<T>): T[] =>
	Object.values(collection).flatMap((record) =>
		record.deleted ? [] : [record.value],
	);

/**
 * `current` with each record replaced by its merged version, dropped when
 * deleted, and new records placed by `createdAt` (lists are newest first),
 * so a sync never reshuffles what this device already shows.
 */
export const applyToList = <T extends { id: string; createdAt: number }>(
	current: readonly T[],
	merged: ReadonlyMap<string, T>,
): T[] => {
	const next = current.flatMap((item) => merged.get(item.id) ?? []);
	const known = new Set(next.map(({ id }) => id));
	const added = [...merged.values()]
		.filter(({ id }) => !known.has(id))
		.sort((a, b) => b.createdAt - a.createdAt);
	for (const item of added) {
		const index = next.findIndex(({ createdAt }) => createdAt < item.createdAt);
		next.splice(index === -1 ? next.length : index, 0, item);
	}
	return next;
};
