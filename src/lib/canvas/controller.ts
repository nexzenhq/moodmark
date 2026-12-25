/**
 * Runs one open board: joins Excalidraw, the layer under it, and storage.
 * The nav, context bar and tray only see the `CanvasController` it returns.
 */
import {
  CaptureUpdateAction,
  mutateElement,
  newElementWith,
  viewportCoordsToSceneCoords,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/excalidraw/element/types";
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  NormalizedZoomValue,
} from "@excalidraw/excalidraw/types";
import { toast } from "sonner";
import type { CanvasBridge } from "@/lib/canvas/bridge";
import type { CanvasController } from "@/lib/canvas/controller-types";
import { readFile } from "@/lib/canvas/db";
import { toElements } from "@/lib/canvas/elements";
import { renderPng } from "@/lib/canvas/export-png";
import {
  boundsOf,
  findFreeCenter,
  layoutAround,
  type Box,
} from "@/lib/canvas/geometry";
import {
  intakeFromLibrary,
  intakeImages,
  intakeImageUrl,
  intakeLinks,
  type Intake,
} from "@/lib/canvas/intake";
import {
  isItem,
  toAdoptedData,
  toCanvasItem,
  toCustomData,
} from "@/lib/canvas/item-data";
import { createItemViews } from "@/lib/canvas/item-view";
import { chooseLiveSites, LIVE_PRIORITY } from "@/lib/canvas/live-sites";
import { organizeElements } from "@/lib/canvas/organize";
import {
  mergeElements,
  readStoredScene,
  saveScene,
  type SceneSnapshot,
} from "@/lib/canvas/scene";
import { captureSites } from "@/lib/canvas/site-capture";
import { createPlayerSession } from "@/lib/canvas/player-session";
import { getItemPlayer } from "@/lib/canvas/players";
import { fitPost } from "@/lib/canvas/post-size";
import { requestFrameReload } from "@/lib/canvas/site-reload";
import { resizeSiteData } from "@/lib/canvas/site-resize";
import { describeSelection, describeStyle } from "@/lib/canvas/selection";
import type { Underlay, UnderlayItem } from "@/lib/canvas/underlay";
import { fileDateStamp } from "@/lib/download";
import { isImageLink } from "@/lib/media/image-link";
import { saveImageBlob } from "@/lib/media/save";
import {
  $canvasBoards,
  $canvasInteractiveId,
  $canvasLive,
  $canvasLiveIds,
  $canvasReloads,
  setCanvasInteractiveId,
  setCanvasLiveIds,
  setCanvasReload,
  syncCanvasEditor,
} from "@/stores/canvas";

const SAVE_DELAY_MS = 500;
const HOVER_DELAY_MS = 300;
/** Time for a site to finish its intro animations. */
const SETTLE_MS = 1_500;
const LEAVE_CAPTURE_MS = 250;
/** A site being reloaded is kept live no longer than this. */
const RELOAD_TIMEOUT_MS = 20_000;
const LIVE_CHECK_MS = 5_000;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 30;
const CHANNEL_NAME = "moodmark-canvas";

type ControllerOptions = {
  boardId: string;
  api: ExcalidrawImperativeAPI;
  /** The canvas with the sites under it. */
  root: HTMLElement;
  /** Excalidraw's root element. */
  container: HTMLElement;
  bridge: CanvasBridge | null;
  underlay: Underlay;
  /** Files already stored, by id. */
  savedFiles: Set<string>;
  isDark: () => boolean;
  onItems: (items: UnderlayItem[]) => void;
  /** The board was deleted in another tab. */
  onDeleted: () => void;
};

type Point = { clientX: number; clientY: number };

export type CanvasSession = CanvasController & {
  handleChange: (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
  handleView: (scrollX: number, scrollY: number, zoom: number) => void;
  handlePointerMove: (event: PointerEvent) => void;
  handlePointerLeave: () => void;
  handleSiteLoad: (event: Event) => void;
  /** The single selected item, if that is all that's selected. */
  getSelectedItemId: () => string | undefined;
  destroy: () => void;
};

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export const createCanvasSession = ({
  boardId,
  api,
  root,
  container,
  bridge,
  underlay,
  savedFiles,
  isDark,
  onItems,
  onDeleted,
}: ControllerOptions): CanvasSession => {
  let destroyed = false;
  let items: UnderlayItem[] = [];

  // Saving

  const channel = new BroadcastChannel(CHANNEL_NAME);
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let saving: Promise<void> = Promise.resolve();
  let lastSaved = "";
  let saveFailed = false;

  /** Merged only now: things may have been drawn while those were read. */
  const applyStored = (stored: readonly OrderedExcalidrawElement[]) => {
    if (destroyed) return;
    api.updateScene({
      elements: mergeElements(
        api.getSceneElementsIncludingDeleted(),
        stored,
        api.getAppState(),
      ),
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  /** Changes when there is something to save: elements, view or grid. */
  const fingerprint = (
    elements: readonly OrderedExcalidrawElement[],
    { scrollX, scrollY, zoom, gridModeEnabled }: AppState,
  ) => {
    let hash = 0;
    for (const { version, versionNonce } of elements)
      hash = (hash * 31 + version * 17 + versionNonce) | 0;
    return [
      elements.length,
      hash,
      scrollX,
      scrollY,
      zoom.value,
      gridModeEnabled,
    ].join(" ");
  };

  /**
   * What to save, as of the last change. Excalidraw drops its scene when it
   * unmounts, so the save on leaving can't read it from there.
   */
  let latest: SceneSnapshot | undefined;

  const save = async (snapshot: SceneSnapshot) => {
    const { elements, appState } = snapshot;
    const state = fingerprint(elements, appState);
    if (state === lastSaved) return;
    try {
      const result = await saveScene(boardId, snapshot);
      if (result === "deleted") {
        if (!destroyed) onDeleted();
        return;
      }
      lastSaved = state;
      saveFailed = false;
      channel.postMessage(boardId);
      if (result) applyStored(result);
    } catch (cause) {
      console.error("Could not save the board.", cause);
      if (!saveFailed) toast.error("Could not save this board.");
      saveFailed = true;
    }
  };

  /** One save at a time; a newer one waits for the one running. */
  const flush = () => {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    const snapshot = latest;
    if (snapshot) saving = saving.then(() => save(snapshot));
    return saving;
  };

  const scheduleSave = () => {
    saveTimer ??= setTimeout(() => void flush(), SAVE_DELAY_MS);
  };

  const mergeFromOtherTab = async () => {
    const stored = await readStoredScene(boardId, savedFiles);
    if (!stored || destroyed) return;
    if (stored.files.length > 0) {
      for (const { id } of stored.files) savedFiles.add(id);
      api.addFiles(stored.files);
    }
    applyStored(stored.elements);
  };

  channel.onmessage = (event: MessageEvent<unknown>) => {
    if (event.data !== boardId) return;
    void mergeFromOtherTab().catch((cause) =>
      console.error("Could not read another tab's changes.", cause),
    );
  };

  const handleVisibilityChange = () => {
    if (document.hidden) void flush();
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);
  const handlePageHide = () => void flush();
  window.addEventListener("pagehide", handlePageHide);

  // Live sites

  let live: ReadonlyMap<string, number> = new Map();
  let hoveredId: string | undefined;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let hoverCandidate: string | undefined;
  let liveFrame: number | undefined;

  /** Sites being reloaded, and when to give up on them. */
  const reloads = new Map<string, ReturnType<typeof setTimeout>>();
  /** Those that must load before they can be reloaded past the cache. */
  const reloadsOnLoad = new Set<string>();

  const priorityOf = (
    { id, data }: UnderlayItem,
    visible: boolean,
    selectedIds: AppState["selectedElementIds"],
  ) => {
    if (data.kind !== "site") return LIVE_PRIORITY.none;
    if ($canvasInteractiveId.get() === id) return LIVE_PRIORITY.interactive;
    if (reloads.has(id)) return LIVE_PRIORITY.selected;
    if (!visible || data.mode === "static") return LIVE_PRIORITY.none;
    if (selectedIds[id]) return LIVE_PRIORITY.selected;
    if (hoveredId === id) return LIVE_PRIORITY.hovered;
    if (data.mode === "live") return LIVE_PRIORITY.pinned;
    return $canvasLive.get() ? LIVE_PRIORITY.toggle : LIVE_PRIORITY.none;
  };

  const updateLive = () => {
    liveFrame = undefined;
    if (destroyed || document.hidden) return;
    const { width, height, selectedElementIds } = api.getAppState();
    const visible = underlay.getVisibleIds({ width, height });
    const wanted = (id: string) =>
      visible.has(id) || reloads.has(id) || $canvasInteractiveId.get() === id;
    const livePlayers = items
      .map(({ id }) => id)
      .filter((id) => players.isLive(id, wanted(id)));
    // A site set to static unloads at once, rather than staying warm.
    const states = items
      .filter(
        ({ id, data }) =>
          data.kind === "site" &&
          !getItemPlayer(data) &&
          (data.mode !== "static" ||
            reloads.has(id) ||
            $canvasInteractiveId.get() === id),
      )
      .map((item) => ({
        id: item.id,
        visible: visible.has(item.id),
        priority: priorityOf(item, visible.has(item.id), selectedElementIds),
      }));
    const now = Date.now();
    const chosen = chooseLiveSites(states, live, now);
    live = new Map([...chosen, ...livePlayers.map((id) => [id, now] as const)]);
    publishLive();
  };

  const getSites = (ids: Iterable<string>) => {
    const wanted = new Set(ids);
    return items.flatMap(({ id, data }) =>
      data.kind === "site" && wanted.has(id) ? [{ id, data }] : [],
    );
  };

  /** A player shows its thumbnail when it isn't live, as it does at first. */
  const capture = (ids: Iterable<string>) =>
    captureSites({
      boardId,
      root,
      underlay,
      sites: getSites(ids).filter(({ data }) => !getItemPlayer(data)),
    });

  /** Sites kept a moment longer, so their last state can be captured. */
  const leaving = new Set<string>();

  const showLive = () =>
    setCanvasLiveIds([...new Set([...live.keys(), ...leaving])].sort());

  /** Shows what is live. A site no longer live is captured, then unloaded. */
  const publishLive = () => {
    const going = $canvasLiveIds
      .get()
      .filter((id) => !live.has(id) && !leaving.has(id));
    for (const id of going) leaving.add(id);
    showLive();
    if (going.length === 0) return;
    void capture(going).finally(() => {
      for (const id of going) leaving.delete(id);
      if (!destroyed) showLive();
    });
  };

  /** After a site loads or is left, once it has settled. */
  const captureTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const captureLater = (id: string, delay: number) => {
    clearTimeout(captureTimers.get(id));
    captureTimers.set(
      id,
      setTimeout(() => {
        captureTimers.delete(id);
        // Being used: it is captured when it is left.
        if ($canvasInteractiveId.get() !== id) void capture([id]);
      }, delay),
    );
  };

  const endReload = (id: string) => {
    clearTimeout(reloads.get(id));
    reloads.delete(id);
    reloadsOnLoad.delete(id);
    setCanvasReload(id, { loading: false });
    // Unloads a site that is kept as a screenshot.
    scheduleLive();
  };

  const getFrame = (id: string) =>
    root.querySelector<HTMLIFrameElement>(
      `[data-canvas-item="${CSS.escape(id)}"] iframe`,
    );

  const replaceFrame = (id: string) =>
    setCanvasReload(id, {
      frameKey: ($canvasReloads.get()[id]?.frameKey ?? 0) + 1,
    });

  /** Whether it could. No picture is taken of the page on its way out. */
  const reloadFrame = async (frame: HTMLIFrameElement) => {
    const { loadedAt } = frame.dataset;
    delete frame.dataset.loadedAt;
    if (await requestFrameReload(frame)) return true;
    if (loadedAt) frame.dataset.loadedAt ??= loadedAt;
    return false;
  };

  const reloadSite = (id: string) => {
    const [site] = getSites([id]);
    if (!site) return;
    clearTimeout(reloads.get(id));
    reloads.set(
      id,
      setTimeout(() => endReload(id), RELOAD_TIMEOUT_MS),
    );
    setCanvasReload(id, { loading: true });
    const frame = getFrame(id);
    // A player reloading itself is asked for by its own page, so the
    // background's Referer rule passes it by and YouTube refuses it
    // (error 152). A new iframe is requested by Moodmark.
    if (getItemPlayer(site.data)) {
      if (frame) replaceFrame(id);
      return;
    }
    if (frame?.dataset.loadedAt) {
      void reloadFrame(frame).then((reloading) => {
        if (!reloading && !destroyed && reloads.has(id)) replaceFrame(id);
      });
      return;
    }
    reloadsOnLoad.add(id);
    // Stuck, or still loading.
    if (frame) replaceFrame(id);
    updateLive();
  };

  /** Once it has settled, a site that isn't otherwise wanted is unloaded. */
  const settleReload = (id: string) => {
    setCanvasReload(id, { loading: false });
    clearTimeout(reloads.get(id));
    reloads.set(
      id,
      setTimeout(() => endReload(id), SETTLE_MS),
    );
  };

  const continueReload = (id: string, frame: HTMLIFrameElement) => {
    if (!reloads.has(id)) return;
    if (!reloadsOnLoad.delete(id)) {
      settleReload(id);
      return;
    }
    // After the item's own load handler, which marks the page as loaded.
    setTimeout(() => {
      void reloadFrame(frame).then((reloading) => {
        if (!reloading && !destroyed && reloads.has(id)) settleReload(id);
      });
    });
  };

  const pastePlainText = async () => {
    try {
      bridge?.pasteText(await navigator.clipboard.readText());
    } catch (cause) {
      console.warn("Could not read the clipboard.", cause);
      toast.error("The clipboard couldn't be read.");
    }
  };

  bridge?.addMenuItems([
    {
      name: "reloadSite",
      isShown: () =>
        describeSelection(api.getSceneElements(), api.getAppState()).item
          ?.kind === "site",
      onSelect: () => {
        const id = getSelectedItemId();
        if (id) reloadSite(id);
      },
    },
    {
      name: "pastePlainText",
      after: "paste",
      onSelect: () => void pastePlainText(),
    },
  ]);

  /** Once the resizing settles. */
  const resizeTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const recaptureResized = (id: string) => {
    clearTimeout(resizeTimers.get(id));
    resizeTimers.set(
      id,
      setTimeout(() => {
        resizeTimers.delete(id);
        if (getFrame(id)) captureLater(id, 0);
        // Kept as a screenshot: live until a new one is taken.
        else if (getSites([id])[0]?.data.mode === "static") reloadSite(id);
      }, SETTLE_MS),
    );
  };

  const getSelectedElements = () => {
    const { selectedElementIds } = api.getAppState();
    return api.getSceneElements().filter(({ id }) => selectedElementIds[id]);
  };

  const getSelectedSite = () => {
    const [element, ...others] = getSelectedElements();
    if (!element || others.length > 0) return undefined;
    return toCanvasItem(element)?.kind === "site" ? element : undefined;
  };

  /** How tall each X post's card is, as it last reported. */
  const cardHeights = new Map<string, number>();
  /** Posts whose card changed, to be made as big. */
  const unfitted = new Set<string>();

  const isPost = (element: ExcalidrawElement) =>
    getItemPlayer(toCanvasItem(element))?.provider === "x";

  const fitPosts = () => {
    // A drag in progress would be left out of its own undo step.
    if (unfitted.size === 0 || api.getAppState().cursorButton === "down")
      return;
    let changed = false;
    const elements = api.getSceneElementsIncludingDeleted().map((element) => {
      if (!unfitted.has(element.id) || element.isDeleted || !isPost(element))
        return element;
      const box = fitPost(element, cardHeights.get(element.id));
      if (box.width === element.width && box.height === element.height)
        return element;
      changed = true;
      return newElementWith(element, box);
    });
    unfitted.clear();
    if (changed)
      api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER });
  };

  bridge?.takeOverItems({
    isItem,
    isPlayer: (element) => getItemPlayer(toCanvasItem(element)) !== null,
    onPlayerClick: (id) => players.handleClick(id),
    toView: createItemViews(),
  });

  // Excalidraw's own rule: Shift keeps an item's shape, and frees an image's.
  bridge?.setResizeHandler((originals, handle, shiftKey) => {
    const selected = getSelectedElements();
    for (const post of selected.filter(isPost)) {
      const start = originals.get(post.id);
      const { width } = fitPost(post, undefined);
      // As wide as before, it keeps its height: undone, its card wouldn't
      // report again. One that changed meanwhile is fitted afterwards.
      const height =
        start?.width === width ? start.height : cardHeights.get(post.id);
      // Several scale as one, each from its own corner.
      const from = selected.length === 1 ? start : undefined;
      mutateElement(post, fitPost(post, height, from, from && handle));
    }
    const element = handle === "rotation" ? undefined : getSelectedSite();
    const start = element && originals.get(element.id);
    const customData = start && resizeSiteData(start, element.width, shiftKey);
    if (!customData) return;
    // In place, like Excalidraw's own resize: one undo reverts both.
    mutateElement(element, { customData });
    recaptureResized(element.id);
  });

  /** At most once a frame, however many things changed. */
  const scheduleLive = () => {
    liveFrame ??= requestAnimationFrame(updateLive);
  };

  const liveTimer = setInterval(scheduleLive, LIVE_CHECK_MS);
  const stopLiveToggle = $canvasLive.listen((on) => {
    // Turning it off unloads what only the toggle kept alive.
    if (!on) live = new Map();
    scheduleLive();
  });

  const setHoverCandidate = (id: string | undefined) => {
    if (id === hoverCandidate) return;
    hoverCandidate = id;
    clearTimeout(hoverTimer);
    hoverTimer = undefined;
    if (hoveredId !== undefined) {
      hoveredId = undefined;
      scheduleLive();
    }
    if (id === undefined) return;
    hoverTimer = setTimeout(() => {
      hoveredId = id;
      scheduleLive();
    }, HOVER_DELAY_MS);
  };

  const toScene = ({ clientX, clientY }: Point) =>
    viewportCoordsToSceneCoords({ clientX, clientY }, api.getAppState());

  /** Embeds looked at: only ones that changed are looked at again. */
  const seenEmbeds = new Map<string, { link: unknown; customData: unknown }>();

  /**
   * Makes pasted embeds, and ones whose link was edited, the sites they
   * stand for. A pasted one's data is part of its paste; an edited link and
   * its data are one undo step.
   */
  const adoptEmbeds = (elements: readonly OrderedExcalidrawElement[]) => {
    const adopted = new Map<string, Record<string, unknown>>();
    for (const element of elements) {
      if (element.type !== "embeddable" || element.isDeleted) continue;
      const { id, link, customData } = element;
      const seen = seenEmbeds.get(id);
      if (seen?.link === link && seen.customData === customData) continue;
      seenEmbeds.set(id, { link, customData });
      const data = toAdoptedData(element);
      if (!data) continue;
      // Excalidraw changes a link in place, not captured yet: this joins it.
      if (seen && seen.link !== link) {
        bridge?.captureNextChange();
        mutateElement(element, { customData: data });
      } else adopted.set(id, data);
    }
    if (adopted.size === 0) return;
    api.updateScene({
      elements: api.getSceneElementsIncludingDeleted().map((element) => {
        const customData = adopted.get(element.id);
        return customData ? newElementWith(element, { customData }) : element;
      }),
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  // Editing

  let lastPoint: Point | undefined;

  const focus = () => container.focus({ preventScroll: true });

  /** The same place on the board, wherever the view is by then. */
  const holdPoint = (point: Point) => {
    const { x, y } = toScene(point);
    return (): Point => {
      const { scrollX, scrollY, zoom, offsetLeft, offsetTop } =
        api.getAppState();
      return {
        clientX: (x + scrollX) * zoom.value + offsetLeft,
        clientY: (y + scrollY) * zoom.value + offsetTop,
      };
    };
  };

  const viewCenter = (): Point => {
    const { offsetLeft, offsetTop, width, height } = api.getAppState();
    return { clientX: offsetLeft + width / 2, clientY: offsetTop + height / 2 };
  };

  const isInView = (box: Box) => {
    const { scrollX, scrollY, zoom, width, height } = api.getAppState();
    return (
      box.x + scrollX >= 0 &&
      box.y + scrollY >= 0 &&
      (box.x + box.width + scrollX) * zoom.value <= width &&
      (box.y + box.height + scrollY) * zoom.value <= height
    );
  };

  const place = ({ items: added, files, failed }: Intake, point?: Point) => {
    if (destroyed) return;
    if (failed > 0)
      toast.error(
        `${plural(failed, "image")} couldn't be added to the canvas.`,
      );
    if (added.length === 0) return;
    if (files.length > 0) {
      for (const { id } of files) savedFiles.add(id);
      api.addFiles(files);
    }
    const boxes = layoutAround(added, 0, 0);
    const size = boundsOf(boxes) ?? { width: 0, height: 0 };
    // Dropped things go where they were dropped; the rest find free space.
    const center = point
      ? toScene(point)
      : findFreeCenter(size, toScene(viewCenter()), api.getSceneElements());
    const elements = toElements(
      added,
      boxes.map((box) => ({
        ...box,
        x: box.x + center.x,
        y: box.y + center.y,
      })),
    );
    // Sites go under everything, so drawings stay on top of them.
    const under = elements.filter(isItem);
    const over = elements.filter((element) => !isItem(element));
    const current = api.getSceneElementsIncludingDeleted();
    const lastItem = current.findLastIndex(isItem);
    api.updateScene({
      elements: [
        ...current.slice(0, lastItem + 1),
        ...under,
        ...current.slice(lastItem + 1),
        ...over,
      ],
      appState: {
        selectedElementIds: Object.fromEntries(
          elements.map(({ id }) => [id, true as const]),
        ),
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    api.setActiveTool({ type: "selection" });
    const block = {
      ...size,
      x: center.x - size.width / 2,
      y: center.y - size.height / 2,
    };
    if (point) focus();
    else if (!isInView(block))
      api.scrollToContent(elements, { animate: true, duration: 250 });
  };

  const setZoom = (value: number) => {
    const appState = api.getAppState();
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    // Keeps the middle of the view where it is.
    const centerX = appState.width / 2;
    const centerY = appState.height / 2;
    const shift = 1 / zoom - 1 / appState.zoom.value;
    api.updateScene({
      appState: {
        zoom: { value: zoom as NormalizedZoomValue },
        scrollX: appState.scrollX + centerX * shift,
        scrollY: appState.scrollY + centerY * shift,
      },
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  const zoomToFit = () =>
    api.scrollToContent(api.getSceneElements(), {
      fitToViewport: true,
      viewportZoomFactor: 0.8,
      maxZoom: 1,
      animate: true,
      duration: 250,
    });

  const getSelectedItemId = () => {
    const { ids, item } = describeSelection(
      api.getSceneElements(),
      api.getAppState(),
    );
    return item ? ids[0] : undefined;
  };

  const interact = (id: string) => {
    const item = items.find((candidate) => candidate.id === id);
    if (!item || item.data.kind === "linked-image") return;
    const { data } = item;
    if (data.kind === "video" && !data.url) {
      if (data.pageUrl) window.open(data.pageUrl, "_blank", "noopener");
      return;
    }
    players.cancelOpening();
    setHoverCandidate(undefined);
    players.hideHint();
    setCanvasInteractiveId(id);
    updateLive();
  };

  const activate = (id: string) => {
    players.toggle(id);
    interact(id);
  };

  const players = createPlayerSession({
    root,
    getItems: () => items,
    getFrame,
    getPointed: (event) => {
      const { activeTool } = api.getAppState();
      const onCanvas = event.target instanceof HTMLCanvasElement;
      if (activeTool.type !== "selection" || !onCanvas) return null;
      const { x, y } = toScene(event);
      const element = bridge?.getElementAt(x, y);
      return element ? { element, x, y } : null;
    },
    interact,
    scheduleLive,
    onPostHeight: (id, height) => {
      cardHeights.set(id, height);
      unfitted.add(id);
      fitPosts();
    },
  });

  const stopInteracting = () => {
    players.cancelOpening();
    const id = $canvasInteractiveId.get();
    if (!id) return;
    setCanvasInteractiveId("");
    captureLater(id, LEAVE_CAPTURE_MS);
    focus();
    scheduleLive();
  };

  // Export

  const renderExport = () => {
    const appState = api.getAppState();
    const all = api.getSceneElements();
    const selected = all.filter(
      (element) =>
        appState.selectedElementIds[element.id] ||
        (element.type === "text" &&
          element.containerId !== null &&
          appState.selectedElementIds[element.containerId]) ||
        (element.frameId !== null &&
          appState.selectedElementIds[element.frameId]),
    );
    const elements = selected.length > 0 ? selected : all;
    if (elements.length === 0) return null;
    const board = $canvasBoards.get().find(({ id }) => id === boardId);
    return renderPng({
      elements,
      files: api.getFiles(),
      background: board?.background ?? "#ffffff",
      dark: isDark(),
    });
  };

  const withExport = async (
    task: (png: Promise<Blob>) => Promise<void>,
    done: string,
  ) => {
    const png = renderExport();
    if (!png) {
      toast.error("There is nothing on this board yet.");
      return;
    }
    const toastId = toast.loading("Drawing the picture…");
    try {
      await task(png);
      toast.success(done, { id: toastId });
    } catch (cause) {
      console.error("Could not export the board.", cause);
      toast.error("Could not export the board.", { id: toastId });
    }
  };

  const downloadPng = async (png: Blob) => {
    const board = $canvasBoards.get().find(({ id }) => id === boardId);
    const name = (board?.name ?? "board").replace(/[^\p{L}\p{N}]+/gu, "_");
    const url = URL.createObjectURL(png);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `moodmark_${fileDateStamp()}_${name}.png`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return {
    boardId,
    focus,
    setTool: (type) => {
      api.setActiveTool({ type, locked: api.getAppState().activeTool.locked });
      focus();
    },
    toggleToolLock: () => {
      const { activeTool } = api.getAppState();
      if (activeTool.type === "custom") return;
      api.setActiveTool({ type: activeTool.type, locked: !activeTool.locked });
      focus();
    },
    run: (name, value) => {
      bridge?.run(name, value);
    },
    zoomBy: (factor) => setZoom(api.getAppState().zoom.value * factor),
    resetZoom: () => setZoom(1),
    zoomToFit: () => {
      zoomToFit();
      focus();
    },
    toggleGrid: () => {
      api.updateScene({
        appState: { gridModeEnabled: !api.getAppState().gridModeEnabled },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    },
    openHelp: () => {
      api.updateScene({ appState: { openDialog: { name: "help" } } });
    },
    addItems: async (kind, ids, point) => {
      place(await intakeFromLibrary(kind, ids), point);
    },
    fill: async (siteIds, mediaIds) => {
      const sites = await intakeFromLibrary("site", siteIds);
      const media = await intakeFromLibrary("media", mediaIds);
      place({
        items: [...sites.items, ...media.items],
        files: media.files,
        failed: media.failed,
      });
      zoomToFit();
    },
    addImages: async (blobs, point) => {
      place(await intakeImages(blobs), point);
    },
    addLinks: async (urls) => {
      const getPoint = holdPoint(lastPoint ?? viewCenter());
      const toastId = urls.some(isImageLink)
        ? toast.loading("Adding the image…")
        : undefined;
      const intake = await intakeLinks(urls);
      if (toastId !== undefined) toast.dismiss(toastId);
      place(intake, getPoint());
    },
    addImageUrl: async (url, point) => {
      const getPoint = holdPoint(point);
      const toastId = toast.loading("Adding the image…");
      try {
        const intake = await intakeImageUrl(url);
        toast.dismiss(toastId);
        place(intake, getPoint());
      } catch (cause) {
        console.warn("Could not add a dragged image.", cause);
        toast.error("That image couldn't be added.", { id: toastId });
      }
    },
    updateSite: (id, change) => {
      api.updateScene({
        elements: api.getSceneElementsIncludingDeleted().map((element) => {
          if (element.id !== id) return element;
          const data = toCanvasItem(element);
          if (data?.kind !== "site") return element;
          return newElementWith(element, {
            customData: {
              ...element.customData,
              ...toCustomData({ ...data, ...change }),
            },
          });
        }),
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    reloadSite,
    interact,
    activate,
    stopInteracting,
    organize: () => {
      const { selectedElementIds } = api.getAppState();
      const selectedIds = new Set(
        Object.keys(selectedElementIds).filter((id) => selectedElementIds[id]),
      );
      const elements = api.getSceneElementsIncludingDeleted();
      // One selected thing has nothing to line up with: tidy the board.
      const moves = organizeElements(
        elements,
        selectedIds.size > 1 ? selectedIds : new Set(),
      );
      if (moves.size > 0)
        api.updateScene({
          elements: elements.map((element) => {
            const move = moves.get(element.id);
            return move ? newElementWith(element, move) : element;
          }),
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
    },
    saveImageToMedia: async (fileId) => {
      try {
        const file = await readFile(fileId);
        if (!file) throw new Error("The image's bytes are missing.");
        await saveImageBlob(file.blob, {});
        toast.success("Saved to Images & Videos.");
      } catch (cause) {
        console.error("Could not save the image.", cause);
        toast.error("Could not save the image.");
      }
    },
    exportPng: () =>
      withExport(async (png) => downloadPng(await png), "Board exported."),
    copyPng: () =>
      withExport(
        // The promise goes straight in, while the click still counts.
        (png) =>
          navigator.clipboard.write([new ClipboardItem({ "image/png": png })]),
        "Board copied as an image.",
      ),
    flush,
    handleChange: (elements, appState, files) => {
      latest = { elements, appState, files, savedFiles };
      if (appState.activeTool.type !== "selection") players.hideHint();
      const changed = underlay.setElements(elements);
      if (changed) {
        items = changed;
        onItems(changed);
        const interactiveId = $canvasInteractiveId.get();
        if (interactiveId && !changed.some(({ id }) => id === interactiveId))
          stopInteracting();
      }
      syncCanvasEditor({
        tool: appState.activeTool.type,
        toolLocked: appState.activeTool.locked,
        zoom: appState.zoom.value,
        grid: appState.gridModeEnabled,
        empty: elements.every(({ isDeleted }) => isDeleted),
        history: bridge?.getHistory() ?? { canUndo: false, canRedo: false },
        selection: describeSelection(elements, appState),
        style: describeStyle(elements, appState),
      });
      scheduleLive();
      scheduleSave();
      adoptEmbeds(elements);
      fitPosts();
    },
    handleView: (scrollX, scrollY, zoom) => {
      // Whatever is under the pointer now, it was not moved there.
      players.hideHint();
      underlay.setView({ scrollX, scrollY, zoom });
      scheduleLive();
    },
    handlePointerMove: (event) => {
      lastPoint = { clientX: event.clientX, clientY: event.clientY };
      players.handlePointerMove(event);
      // Dragging or drawing over a site is not a wish to see it live.
      if (event.buttons !== 0) {
        setHoverCandidate(undefined);
        return;
      }
      const { x, y } = toScene(event);
      setHoverCandidate(underlay.getItemAt(x, y));
    },
    handleSiteLoad: ({ target }) => {
      if (!(target instanceof HTMLIFrameElement)) return;
      const id =
        target.closest<HTMLElement>("[data-canvas-item]")?.dataset.canvasItem;
      if (!id) return;
      players.handleLoad(id, target);
      captureLater(id, SETTLE_MS);
      continueReload(id, target);
    },
    handlePointerLeave: () => {
      setHoverCandidate(undefined);
      players.hideHint();
    },
    getSelectedItemId,
    destroy: () => {
      void flush().finally(() => channel.close());
      destroyed = true;
      clearInterval(liveTimer);
      clearTimeout(hoverTimer);
      players.destroy();
      for (const timer of captureTimers.values()) clearTimeout(timer);
      for (const timer of resizeTimers.values()) clearTimeout(timer);
      for (const timer of reloads.values()) clearTimeout(timer);
      if (liveFrame !== undefined) cancelAnimationFrame(liveFrame);
      stopLiveToggle();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    },
  };
};
