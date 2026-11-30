import { describe, expect, test } from "bun:test";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { toInternals } from "@/lib/canvas/bridge";
import {
	findFreeCenter,
	layoutColumns,
	newMediaSize,
	type Box,
} from "@/lib/canvas/geometry";
import { toCanvasItemData, toCustomData } from "@/lib/canvas/item-data";
import {
	chooseLiveSites,
	IDLE_UNLOAD_MS,
	LIVE_PRIORITY,
	OFFSCREEN_UNLOAD_MS,
} from "@/lib/canvas/live-sites";
import { organizeElements } from "@/lib/canvas/organize";
import { resizeSiteData } from "@/lib/canvas/site-resize";
import { createUnderlay } from "@/lib/canvas/underlay";

const site = (id: string, priority: number, visible = true) => ({
	id,
	priority,
	visible,
});

describe("chooseLiveSites", () => {
	const { none, toggle, hovered, selected, interactive } = LIVE_PRIORITY;

	test("never goes over the limit, and keeps the most wanted", () => {
		const live = chooseLiveSites(
			[
				site("a", toggle),
				site("b", toggle),
				site("c", hovered),
				site("d", selected),
				site("e", interactive),
			],
			new Map(),
			1000,
			3,
		);
		expect([...live.keys()]).toEqual(["e", "d", "c"]);
	});

	test("sites already live keep their place among equals", () => {
		const live = chooseLiveSites(
			[site("a", toggle), site("b", toggle), site("c", toggle)],
			new Map([["c", 900]]),
			1000,
			2,
		);
		expect(live.has("c")).toBe(true);
		expect(live.size).toBe(2);
	});

	test("stays warm for a while, and for less time out of view", () => {
		const current = new Map([
			["near", 0],
			["far", 0],
		]);
		const sites = [site("near", none), site("far", none, false)];
		const at = (now: number) => [
			...chooseLiveSites(sites, current, now).keys(),
		];
		expect(at(OFFSCREEN_UNLOAD_MS - 1).sort()).toEqual(["far", "near"]);
		expect(at(OFFSCREEN_UNLOAD_MS)).toEqual(["near"]);
		expect(at(IDLE_UNLOAD_MS)).toEqual([]);
	});

	test("a wanted site takes the place of a warm one", () => {
		const live = chooseLiveSites(
			[site("warm", none), site("wanted", hovered)],
			new Map([["warm", 999]]),
			1000,
			1,
		);
		expect([...live.keys()]).toEqual(["wanted"]);
	});
});

describe("toCanvasItemData", () => {
	const of = (data: unknown) => toCanvasItemData({ moodmark: data });

	test("keeps good data as it is", () => {
		const data = {
			kind: "site" as const,
			bookmarkId: "b1",
			url: "https://example.com/",
			title: "Example",
			ogImage: undefined,
			siteWidth: 390,
			mode: "live" as const,
		};
		expect(toCanvasItemData(toCustomData(data))).toEqual(data);
	});

	test("rejects links that are not web links", () => {
		for (const url of [
			"javascript:alert(1)",
			"data:text/html,hi",
			"chrome-extension://abc/page.html",
			"file:///etc/passwd",
			"https://",
			42,
		]) {
			expect(of({ kind: "site", url })).toBeNull();
			expect(of({ kind: "linked-image", url })).toBeNull();
			expect(
				of({ kind: "video", url, posterUrl: url, pageUrl: url }),
			).toBeNull();
		}
	});

	test("repairs unusable widths and modes", () => {
		const repaired = of({
			kind: "site",
			url: "https://example.com",
			siteWidth: 1e9,
			mode: "always",
		});
		expect(repaired).toMatchObject({ siteWidth: 3840, mode: "auto" });
	});

	test("ignores plain drawings", () => {
		expect(toCanvasItemData(undefined)).toBeNull();
		expect(toCanvasItemData({ other: 1 })).toBeNull();
	});
});

describe("geometry", () => {
	const overlap = (a: Box, b: Box) =>
		a.x < b.x + b.width &&
		b.x < a.x + a.width &&
		a.y < b.y + b.height &&
		b.y < a.y + a.height;

	test("columns never overlap", () => {
		const sizes = Array.from({ length: 23 }, (_, index) => ({
			width: 100 + ((index * 37) % 200),
			height: 80 + ((index * 53) % 300),
		}));
		const boxes = layoutColumns(sizes).map((position, index) => ({
			...position,
			...sizes[index]!,
		}));
		for (const [index, box] of boxes.entries())
			for (const other of boxes.slice(index + 1))
				expect(overlap(box, other)).toBe(false);
	});

	test("new items go beside what is in the middle, to the right", () => {
		const size = { width: 100, height: 100 };
		const center = findFreeCenter(size, { x: 0, y: 0 }, [
			{ x: -50, y: -50, ...size },
		]);
		expect(center.x).toBeGreaterThan(100);
		expect(center.y).toBe(0);
	});

	test("media is never enlarged", () => {
		expect(newMediaSize(64, 32)).toEqual({ width: 64, height: 32 });
		expect(newMediaSize(960, 480)).toEqual({ width: 480, height: 240 });
	});
});

const element = (
	id: string,
	x: number,
	y: number,
	extra: Record<string, unknown> = {},
) =>
	({
		id,
		type: "rectangle",
		x,
		y,
		width: 100,
		height: 100,
		angle: 0,
		groupIds: [],
		frameId: null,
		isDeleted: false,
		locked: false,
		boundElements: null,
		...extra,
	}) as unknown as ExcalidrawElement;

describe("organizeElements", () => {
	const apply = (elements: ExcalidrawElement[], selected: string[] = []) => {
		const moves = organizeElements(elements, new Set(selected));
		return new Map(
			elements.map((entry) => [entry.id, { ...entry, ...moves.get(entry.id) }]),
		);
	};

	test("untangles a pile without moving its corner", () => {
		const result = apply([
			element("a", 10, 10),
			element("b", 20, 12),
			element("c", 30, 14),
		]);
		const spots = [...result.values()].map(({ x, y }) => `${x},${y}`);
		expect(new Set(spots).size).toBe(3);
		expect(result.get("a")).toMatchObject({ x: 10, y: 10 });
	});

	test("groups and text in shapes move as one", () => {
		const result = apply([
			element("x", 0, 0),
			element("a", 10, 0, { groupIds: ["g"] }),
			element("b", 40, 30, { groupIds: ["g"] }),
			element("box", 5, 5),
			element("label", 25, 35, { type: "text", containerId: "box" }),
		]);
		const [a, b] = [result.get("a")!, result.get("b")!];
		expect([b.x - a.x, b.y - a.y]).toEqual([30, 30]);
		const [box, label] = [result.get("box")!, result.get("label")!];
		expect([label.x - box.x, label.y - box.y]).toEqual([20, 30]);
	});

	test("only the selection moves, and locked elements never do", () => {
		const result = apply(
			[
				element("a", 0, 0),
				element("b", 5, 5),
				element("c", 6, 6),
				element("d", 7, 7, { locked: true }),
			],
			["a", "b", "d"],
		);
		expect(result.get("c")).toMatchObject({ x: 6, y: 6 });
		expect(result.get("d")).toMatchObject({ x: 7, y: 7 });
	});

	test("both ends of an arrow follow what they point at", () => {
		const elements = [
			element("a", 0, 0),
			element("b", 10, 10),
			element("arrow", 50, 50, {
				type: "arrow",
				points: [
					[0, 0],
					[30, 20],
				],
				startBinding: { elementId: "a" },
				endBinding: { elementId: "b" },
			}),
		];
		const result = apply(elements);
		const a = result.get("a")!;
		const b = result.get("b")!;
		const arrow = result.get("arrow") as unknown as {
			x: number;
			y: number;
			points: [number, number][];
		};
		expect([arrow.x, arrow.y]).toEqual([50 + a.x, 50 + a.y]);
		const [endX, endY] = arrow.points[1]!;
		expect([arrow.x + endX, arrow.y + endY]).toEqual([
			80 + b.x - 10,
			70 + b.y - 10,
		]);
	});
});

describe("toInternals", () => {
	test("refuses an app that lost something the nav needs", () => {
		const action = {};
		const actions = new Proxy({}, { get: () => action });
		const app = {
			actionManager: { actions, executeAction: () => undefined },
			history: { isUndoStackEmpty: true, isRedoStackEmpty: true },
		};
		expect(toInternals(app)).not.toBeNull();
		expect(toInternals(undefined)).toBeNull();
		expect(toInternals({ ...app, history: {} })).toBeNull();
		expect(
			toInternals({
				...app,
				actionManager: { ...app.actionManager, actions: { undo: action } },
			}),
		).toBeNull();
	});
});

describe("underlay", () => {
	const item = (id: string, x: number, index = 0) =>
		element(id, x, 0, {
			type: "image",
			opacity: 100,
			index,
			customData: SITE,
		});
	const SITE = toCustomData({
		kind: "site",
		bookmarkId: "",
		url: "https://example.com/",
		title: "",
		siteWidth: 1440,
		mode: "auto",
	});

	test("reports items only when they change, in a stable order", () => {
		const underlay = createUnderlay();
		const first = underlay.setElements([item("b", 0), item("a", 200)]);
		expect(first?.map(({ id }) => id)).toEqual(["a", "b"]);
		// Moved, and restacked: the nodes move, but React has nothing to do.
		expect(underlay.setElements([item("a", 300), item("b", 0)])).toBeNull();
		expect(underlay.getPlacement("a")?.x).toBe(300);
		expect(underlay.setElements([item("a", 300)])?.map(({ id }) => id)).toEqual(
			["a"],
		);
	});

	test("finds the topmost item, following rotation", () => {
		const underlay = createUnderlay();
		const turned = { ...item("turned", 0), angle: Math.PI / 4 };
		underlay.setElements([item("under", 0), turned as ExcalidrawElement]);
		expect(underlay.getItemAt(50, 50)).toBe("turned");
		expect(underlay.getItemAt(2, 2)).toBe("under");
		expect(underlay.getItemAt(500, 500)).toBeUndefined();
	});
});

describe("resizeSiteData", () => {
	const start = {
		width: 640,
		customData: {
			other: true,
			...toCustomData({
				kind: "site",
				bookmarkId: "",
				url: "https://example.com/",
				title: "",
				siteWidth: 1440,
				mode: "auto",
			}),
		},
	};
	const widthAt = (width: number, scaled = false) => {
		const data = toCanvasItemData(resizeSiteData(start, width, scaled));
		return data?.kind === "site" ? data.siteWidth : undefined;
	};

	test("lays the page out wider or narrower, at the same scale", () => {
		expect(widthAt(320)).toBe(720);
		expect(widthAt(1280)).toBe(2880);
		expect(widthAt(640)).toBe(1440);
	});

	test("keeps the width when scaled, and within its limits", () => {
		expect(widthAt(320, true)).toBe(1440);
		expect(widthAt(1)).toBe(240);
		expect(widthAt(10_000)).toBe(3840);
	});

	test("keeps other data, and leaves anything but sites alone", () => {
		expect(resizeSiteData(start, 320, false)).toMatchObject({ other: true });
		expect(resizeSiteData({ width: 1 }, 2, false)).toBeNull();
	});
});
