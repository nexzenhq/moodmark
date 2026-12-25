/**
 * Positions the sites, videos and linked images that sit under the drawing
 * canvas. Each is a transparent Excalidraw element with a DOM node beneath
 * it, so drawings can go on top of live sites.
 *
 * Runs outside React: nodes are laid out once in scene coordinates, and
 * panning or zooming only changes the one transform on their parent. Nodes
 * are never reordered in the DOM, which would reload their iframes; layers
 * are a `z-index`.
 */
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { toCanvasItem } from "@/lib/canvas/item-data";
import { getItemPlayer } from "@/lib/canvas/players";
import type { CanvasItemData } from "@/types/canvas";

export type CanvasView = { scrollX: number; scrollY: number; zoom: number };

export type UnderlayItem = { id: string; data: CanvasItemData };

type Placement = {
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
};

type Size = { width: number; height: number };

/** Smaller than this on screen, a site is not worth loading. Players always are. */
const MIN_LIVE_SCREEN_WIDTH = 120;

const isSameItem = (
  previous: ExcalidrawElement | undefined,
  next: ExcalidrawElement,
) => previous?.customData === next.customData && previous?.link === next.link;

const isPlacedLike = (
  previous: ExcalidrawElement | undefined,
  next: ExcalidrawElement,
) =>
  previous !== undefined &&
  previous.x === next.x &&
  previous.y === next.y &&
  previous.width === next.width &&
  previous.height === next.height &&
  previous.angle === next.angle &&
  previous.opacity === next.opacity &&
  isSameItem(previous, next);

/** Whether a scene point is inside an element, rotation included. */
export const isInside = (
  { x, y, width, height, angle }: Omit<Placement, "opacity">,
  pointX: number,
  pointY: number,
) => {
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const dx = pointX - centerX;
  const dy = pointY - centerY;
  return (
    Math.abs(dx * cos - dy * sin) <= width / 2 &&
    Math.abs(dx * sin + dy * cos) <= height / 2
  );
};

export const createUnderlay = () => {
  /** Each item has a node per layer: itself, and its link above the canvas. */
  const nodes = new Map<string, Set<HTMLElement>>();
  const worlds = new Set<HTMLElement>();
  /** Excalidraw mutates elements in place, so copies are compared. */
  const placed = new Map<string, ExcalidrawElement>();
  const layers = new Map<string, number>();
  let view: CanvasView = { scrollX: 0, scrollY: 0, zoom: 1 };
  let items: ReadonlyMap<string, UnderlayItem> = new Map();

  const placeNode = (id: string) => {
    for (const node of nodes.get(id) ?? []) placeOne(id, node);
  };

  const placeOne = (id: string, node: HTMLElement) => {
    const element = placed.get(id);
    if (!element) return;
    const { x, y, width, height, angle, opacity } = element;
    const data = toCanvasItem(element);
    const scale =
      data?.kind === "site" && !getItemPlayer(data)
        ? width / data.siteWidth
        : 1;
    const { style } = node;
    style.left = `${x}px`;
    style.top = `${y}px`;
    style.width = `${width}px`;
    style.height = `${height}px`;
    style.transform = angle ? `rotate(${angle}rad)` : "";
    style.opacity = String(opacity / 100);
    style.setProperty("--item-scale", String(scale));
    style.setProperty("--item-height", `${height / scale}px`);
  };

  const placeLayer = (id: string) => {
    for (const node of nodes.get(id) ?? [])
      node.style.zIndex = String(layers.get(id) ?? 0);
  };

  const placeWorld = () => {
    const { scrollX, scrollY, zoom } = view;
    for (const { style } of worlds) {
      style.transform = `scale(${zoom}) translate(${scrollX}px, ${scrollY}px)`;
      style.setProperty("--zoom", String(zoom));
    }
  };

  return {
    /** A layer in scene coordinates, moved by every pan and zoom. */
    addLayer: (element: HTMLElement) => {
      worlds.add(element);
      placeWorld();
      return () => {
        worlds.delete(element);
      };
    },
    setNode: (id: string, node: HTMLElement) => {
      const own = nodes.get(id) ?? new Set();
      nodes.set(id, own.add(node));
      placeNode(id);
      placeLayer(id);
      return () => {
        own.delete(node);
        if (own.size === 0 && nodes.get(id) === own) nodes.delete(id);
      };
    },
    setView: (next: CanvasView) => {
      view = next;
      placeWorld();
    },
    /**
     * Moves the nodes to match the scene. Returns the items when they
     * changed (added, removed, or their data edited), else `null`.
     */
    setElements: (elements: readonly ExcalidrawElement[]) => {
      const next: UnderlayItem[] = [];
      const seen = new Set<string>();
      let changed = false;
      for (const element of elements) {
        if (element.isDeleted || element.type !== "embeddable") continue;
        const previous = placed.get(element.id);
        const moved = !isPlacedLike(previous, element);
        if (!moved) {
          const item = items.get(element.id);
          if (!item) continue;
          seen.add(element.id);
          next.push(item);
        } else {
          const data = toCanvasItem(element);
          if (!data) continue;
          const item = isSameItem(previous, element)
            ? items.get(element.id)
            : undefined;
          if (!item) changed = true;
          seen.add(element.id);
          next.push(item ?? { id: element.id, data });
          placed.set(element.id, { ...element });
          placeNode(element.id);
        }
        const layer = next.length;
        if (layers.get(element.id) !== layer) {
          layers.set(element.id, layer);
          placeLayer(element.id);
        }
      }
      for (const id of placed.keys()) {
        if (seen.has(id)) continue;
        placed.delete(id);
        layers.delete(id);
        changed = true;
      }
      if (!changed) return null;
      // A stable order, so React never moves a node that is already there.
      next.sort((a, b) => (a.id < b.id ? -1 : 1));
      items = new Map(next.map((item) => [item.id, item]));
      return next;
    },
    /** A new object for every pan and zoom. */
    getView: (): CanvasView => view,
    /** Items layered over this one. */
    getItemsAbove: (id: string): Placement[] => {
      const layer = layers.get(id) ?? 0;
      return [...placed]
        .filter(([other]) => (layers.get(other) ?? 0) > layer)
        .map(([, element]) => element);
    },
    getPlacement: (id: string): Placement | undefined => placed.get(id),
    /** The topmost item at a scene point. Drawings above it don't count. */
    getItemAt: (x: number, y: number) => {
      let found: string | undefined;
      let foundLayer = -1;
      for (const [id, element] of placed) {
        const layer = layers.get(id) ?? 0;
        if (layer < foundLayer || !isInside(element, x, y)) continue;
        found = id;
        foundLayer = layer;
      }
      return found;
    },
    /** Items on screen and, unless they are players, big enough to be worth loading. */
    getVisibleIds: ({ width, height }: Size) => {
      const { scrollX, scrollY, zoom } = view;
      const visible = new Set<string>();
      for (const [id, element] of placed) {
        const small = element.width * zoom < MIN_LIVE_SCREEN_WIDTH;
        if (small && !getItemPlayer(toCanvasItem(element))) continue;
        const left = (element.x + scrollX) * zoom;
        const top = (element.y + scrollY) * zoom;
        if (left > width || left + element.width * zoom < 0) continue;
        if (top > height || top + element.height * zoom < 0) continue;
        visible.add(id);
      }
      return visible;
    },
  };
};

export type Underlay = ReturnType<typeof createUnderlay>;
