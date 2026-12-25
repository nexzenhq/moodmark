import { describe, expect, test } from "bun:test";
import { fitPost } from "@/lib/canvas/post-size";
import { readPostHeight } from "@/lib/canvas/players";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { toInternals } from "@/lib/canvas/bridge";
import {
  findFreeCenter,
  layoutColumns,
  newMediaSize,
  type Box,
} from "@/lib/canvas/geometry";
import { toKnownElements } from "@/lib/canvas/compat";
import type { StoredElement } from "@/lib/canvas/db";
import { PLACEHOLDER_FILE_ID } from "@/lib/canvas/files";
import {
  EMBED_PROPS,
  toAdoptedData,
  toCanvasItem,
  toCanvasItemData,
  toCustomData,
  toItemLink,
  toPastedLinks,
} from "@/lib/canvas/item-data";
import { createItemViews } from "@/lib/canvas/item-view";
import {
  chooseLiveSites,
  IDLE_UNLOAD_MS,
  LIVE_PRIORITY,
  OFFSCREEN_UNLOAD_MS,
} from "@/lib/canvas/live-sites";
import { organizeElements } from "@/lib/canvas/organize";
import { resizeSiteData } from "@/lib/canvas/site-resize";
import { createUnderlay } from "@/lib/canvas/underlay";
import { isImageLink } from "@/lib/media/image-link";
import type { CanvasItemData, CanvasSiteData } from "@/types/canvas";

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
      renderer: { getRenderableElements: () => undefined },
      imageCache: new Map(),
      getElementAtPosition: () => null,
      getElementLinkAtPosition: () => undefined,
      isIframeLikeElementCenter: () => false,
      handleEmbeddableCenterClick: () => undefined,
      renderEmbeddables: () => null,
    };
    expect(toInternals(app)).not.toBeNull();
    expect(toInternals(undefined)).toBeNull();
    expect(toInternals({ ...app, history: {} })).toBeNull();
    expect(toInternals({ ...app, renderer: {} })).toBeNull();
    expect(toInternals({ ...app, renderEmbeddables: null })).toBeNull();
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
      type: "embeddable",
      link: "https://example.com/",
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
    type: "embeddable" as const,
    link: "https://example.com/",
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
    expect(
      resizeSiteData({ ...start, type: "rectangle" }, 2, false),
    ).toBeNull();
  });
});

describe("items as embeds", () => {
  const SITE: CanvasSiteData = {
    kind: "site",
    bookmarkId: "b1",
    url: "https://example.com",
    title: "Example",
    ogImage: undefined,
    siteWidth: 390,
    mode: "live",
  };
  const embed = (data: CanvasItemData) => ({
    type: "embeddable",
    width: 300,
    link: toItemLink(data),
    customData: toCustomData(data),
  });

  test("are read back as they were", () => {
    expect(toCanvasItem(embed(SITE))).toEqual(SITE);
    expect(toAdoptedData(embed(SITE))).toBeNull();
    const video: CanvasItemData = {
      kind: "video",
      mediaId: "m1",
      url: "https://cdn.example.com/a.mp4",
      posterUrl: undefined,
      pageUrl: "https://youtube.com/watch?v=1",
      title: "",
    };
    expect(toItemLink(video)).toBe(video.pageUrl!);
    expect(toCanvasItem(embed(video))).toEqual(video);
  });

  test("have a link Excalidraw stores unchanged", () => {
    expect(
      toItemLink({ ...SITE, url: 'https://example.com/?q="a"&#section' }),
    ).toBe("https://example.com/?q=%22a%22#section");
  });

  test("made elsewhere are sites, as wide as they are drawn", () => {
    const made = {
      type: "embeddable",
      width: 560,
      link: "https://a.com/x",
      customData: { theirs: 1 },
    };
    expect(toCanvasItem(made)).toMatchObject({
      kind: "site",
      url: "https://a.com/x",
      siteWidth: 560,
    });
    const customData = toAdoptedData(made);
    expect(customData).toMatchObject({ theirs: 1 });
    // Scaled from then on, rather than laid out anew.
    expect(toCanvasItem({ ...made, width: 1000, customData })).toMatchObject({
      siteWidth: 560,
    });
  });

  test("whose link was edited are the site it now leads to", () => {
    const edited = { ...embed(SITE), link: "https://other.com/" };
    expect(toCanvasItem(edited)).toEqual({
      ...SITE,
      bookmarkId: "",
      title: "",
      url: "https://other.com/",
    });
    expect(toAdoptedData(edited)).not.toBeNull();
  });

  test("need a web link", () => {
    for (const link of [null, "", "javascript:alert(1)", "/a", "file:///a"])
      expect(toCanvasItem({ ...embed(SITE), link })).toBeNull();
    expect(toCanvasItem({ ...embed(SITE), type: "image" })).toBeNull();
  });

  test("are shown to Excalidraw's canvas as images, in place", () => {
    const toView = createItemViews();
    const own = element("a", 0, 0, {
      ...embed(SITE),
      width: 300,
      version: 1,
    } as unknown as Partial<ExcalidrawElement>);
    const view = toView(own);
    expect(view).toMatchObject({ type: "image", id: "a", link: null });
    expect(toView(own)).toBe(view);
    Object.assign(own, { x: 50, version: 2 });
    expect(toView(own)).toBe(view);
    expect(view.x).toBe(50);
    Object.assign(own, { width: 400, version: 3 });
    expect(toView(own)).not.toBe(view);
    expect(own.type).toBe("embeddable");
    Object.assign(own, { link: null, version: 4 });
    expect(toView(own)).toBe(own);
  });
});

describe("fitPost", () => {
  const box = { x: 10, y: 20, width: 480, height: 480, angle: 0 };

  test("is as tall as the card, and within X's widths", () => {
    const fit = { x: 10, y: 20, width: 480, height: 225 };
    expect(fitPost(box, 225)).toEqual(fit);
    expect(fitPost({ ...box, width: 900 }, 225).width).toBe(550);
    expect(fitPost({ ...box, width: 90 }, 225).width).toBe(250);
    expect(fitPost(box, undefined).height).toBe(480);
  });

  test("keeps what is across from the handle in place", () => {
    const dragged = { ...box, x: -500, width: 990 };
    const fit = fitPost(dragged, 225, box, "nw");
    expect(fit.x + fit.width).toBe(490);
    expect(fit.y + fit.height).toBe(500);
    // Turned by a quarter, its top left corner is at the top right.
    const turned = fitPost({ ...box, angle: Math.PI / 2 }, 225);
    expect(turned.x + turned.width / 2 + turned.height / 2).toBeCloseTo(490);
    expect(turned.y + turned.height / 2 - turned.width / 2).toBeCloseTo(20);
  });
});

describe("readPostHeight", () => {
  const read = (origin: string, method: string, height: unknown) =>
    readPostHeight({
      origin,
      data: { "twttr.embed": { method, params: [{ height }] } },
    } as MessageEvent<unknown>);

  test("only reads what X's card reports", () => {
    const x = "https://platform.twitter.com";
    expect(read(x, "twttr.private.resize", 225)).toBe(225);
    expect(read(x, "twttr.private.resize", "225")).toBeNull();
    expect(read(x, "twttr.private.resize", 0)).toBeNull();
    expect(read(x, "twttr.private.rendered", 225)).toBeNull();
    expect(read("https://a.com", "twttr.private.resize", 225)).toBeNull();
  });
});

describe("toKnownElements", () => {
  const only = (stored: StoredElement) => toKnownElements([stored])[0];

  test("turns the old placeholder images into embeds", () => {
    const customData = toCustomData({
      kind: "site",
      bookmarkId: "",
      url: "https://example.com/",
      title: "",
      siteWidth: 1440,
      mode: "auto",
    });
    const old = {
      id: "a",
      type: "image",
      version: 7,
      x: 5,
      fileId: PLACEHOLDER_FILE_ID,
      status: "saved",
      scale: [1, 1],
      crop: null,
      customData,
    };
    const { fileId, ...embed } = only(old) as Record<string, unknown>;
    expect(fileId).toBeUndefined();
    expect(embed).toEqual({
      ...EMBED_PROPS,
      id: "a",
      version: 7,
      x: 5,
      link: "https://example.com/",
      customData,
    });
    const image = { ...old, fileId: "abc" };
    expect(only(image)).toBe(image);
  });

  test("turns sticky notes into rectangles with their text", () => {
    const note = { id: "n", type: "stickynote", baseHeight: 10, height: 90 };
    expect(only(note)).toEqual({
      id: "n",
      type: "rectangle",
      height: 90,
      fillStyle: "solid",
    });
    const label = { id: "t", type: "text", baseFontSize: 20, text: "Hi" };
    expect(only(label)).toEqual({ id: "t", type: "text", text: "Hi" });
  });

  // Fails once Excalidraw has sticky notes of its own: then delete
  // `fromStickyNote` in `compat.ts`, and this.
  test("is still needed for sticky notes", async () => {
    const types = new URL(
      "../../../node_modules/@excalidraw/excalidraw/dist/types/excalidraw/element/types.d.ts",
      import.meta.url,
    );
    expect(await Bun.file(types).text()).not.toContain("stickynote");
  });
});

test("pasted text is links only when there is nothing else in it", () => {
  const links = ["https://a.com/x?y=1", "http://b.com"];
  expect(toPastedLinks(` ${links.join("\n\n")}\n`)).toEqual(links);
  for (const text of [
    "",
    "see https://a.com",
    "a.com",
    "javascript:alert(1)",
    "https://",
  ])
    expect(toPastedLinks(text)).toEqual([]);
});

test("links named like an image are told from pages", () => {
  for (const url of ["https://a.com/x.PNG?w=1#a", "https://a.com/x.webp"])
    expect(isImageLink(url)).toBe(true);
  for (const url of ["https://a.com/?f=x.png", "https://a.com/png", "x.png"])
    expect(isImageLink(url)).toBe(false);
});
