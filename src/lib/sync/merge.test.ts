import { describe, expect, test } from "bun:test";
import {
	applyToList,
	mergeCollections,
	mergeData,
	pruneTombstones,
	stampCollection,
	stampLibrary,
} from "./merge";
import type { SyncCollection } from "./types";

type Item = { id: string; title: string; createdAt: number };

const item = (id: string, title = id, createdAt = 0): Item => ({
	id,
	title,
	createdAt,
});

describe("stampCollection", () => {
	const base: SyncCollection<Item> = {
		a: { updatedAt: 1, value: item("a") },
		b: { updatedAt: 1, value: item("b") },
		gone: { updatedAt: 1, deleted: true },
	};

	test("keeps stamps of unchanged items and restamps edits", () => {
		const stamped = stampCollection(base, [item("a"), item("b", "B")], 5);
		expect(stamped.a).toBe(base.a);
		expect(stamped.b).toEqual({ updatedAt: 5, value: item("b", "B") });
	});

	test("turns removed items into tombstones and keeps old ones", () => {
		const stamped = stampCollection(base, [item("a")], 5);
		expect(stamped.b).toEqual({ updatedAt: 5, deleted: true });
		expect(stamped.gone).toBe(base.gone);
	});

	test("ignores key order and undefined fields", () => {
		const reordered = { createdAt: 0, title: "a", id: "a", note: undefined };
		expect(stampCollection(base, [reordered], 5).a).toBe(base.a);
	});
});

describe("mergeCollections", () => {
	test("the latest write wins, tombstones included", () => {
		const merged = mergeCollections<Item>([
			{
				a: { updatedAt: 2, value: item("a", "old") },
				b: { updatedAt: 9, value: item("b") },
			},
			{
				a: { updatedAt: 3, value: item("a", "new") },
				b: { updatedAt: 4, deleted: true },
				c: { updatedAt: 1, deleted: true },
			},
		]);
		expect(merged.a?.value?.title).toBe("new");
		expect(merged.b?.value?.id).toBe("b");
		expect(merged.c?.deleted).toBe(true);
	});

	test("ties pick the same winner in any order", () => {
		const left = { a: { updatedAt: 1, value: item("a", "left") } };
		const right = { a: { updatedAt: 1, value: item("a", "right") } };
		expect(mergeCollections([left, right])).toEqual(
			mergeCollections([right, left]),
		);
	});
});

describe("stampLibrary", () => {
	test("a first sync never lets local tags beat other devices", () => {
		const local = { bookmarks: [], media: [], tags: ["default"] };
		const remote = {
			bookmarks: {},
			media: {},
			tags: { updatedAt: 1, value: ["custom"] },
		};
		const merged = mergeData([stampLibrary(null, local, 10), remote]);
		expect(merged.tags.value).toEqual(["custom"]);
	});

	test("a later tag edit wins once synced", () => {
		const base = {
			bookmarks: {},
			media: {},
			tags: { updatedAt: 1, value: ["a"] },
		};
		const local = { bookmarks: [], media: [], tags: ["b", "a"] };
		const merged = mergeData([stampLibrary(base, local, 10), base]);
		expect(merged.tags.value).toEqual(["b", "a"]);
	});
});

test("pruneTombstones drops only old tombstones", () => {
	const data = {
		bookmarks: {
			old: { updatedAt: 1, deleted: true as const },
			recent: { updatedAt: 20, deleted: true as const },
		},
		media: {},
		tags: { updatedAt: 0, value: [] },
	};
	expect(Object.keys(pruneTombstones(data, 10).bookmarks)).toEqual(["recent"]);
});

describe("applyToList", () => {
	test("keeps local order, updates values and drops deletions", () => {
		const current = [item("b", "b", 2), item("a", "a", 1)];
		const merged = new Map([["a", item("a", "A", 1)]]);
		expect(applyToList(current, merged)).toEqual([item("a", "A", 1)]);
	});

	test("places new items by createdAt, newest first", () => {
		const current = [item("c", "c", 30), item("a", "a", 10)];
		const merged = new Map(
			[
				...current,
				item("d", "d", 40),
				item("b", "b", 20),
				item("z", "z", 0),
			].map((entry) => [entry.id, entry]),
		);
		expect(applyToList(current, merged).map(({ id }) => id)).toEqual([
			"d",
			"c",
			"b",
			"a",
			"z",
		]);
	});
});
