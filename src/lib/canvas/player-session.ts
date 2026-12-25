/** The players of one open board: what is playing, and how they are used. */
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { toCanvasItem } from "@/lib/canvas/item-data";
import {
  commandPlayer,
  getItemPlayer,
  isPlaying,
  listenToPlayer,
  readPlayerMessage,
  readPostHeight,
} from "@/lib/canvas/players";
import type { UnderlayItem } from "@/lib/canvas/underlay";
import { $canvasInteractiveId, setCanvasPlayerHintId } from "@/stores/canvas";

/** Until then a click is not passed on: it may be a double click's second. */
const OPEN_DELAY_MS = 300;
const DRAG_DISTANCE = 4;

type PlayerSessionOptions = {
  root: HTMLElement;
  getItems: () => readonly UnderlayItem[];
  getFrame: (id: string) => HTMLIFrameElement | null;
  /** The topmost element under the pointer, if one can be picked there. */
  getPointed: (
    event: PointerEvent,
  ) => { element: ExcalidrawElement; x: number; y: number } | null;
  interact: (id: string) => void;
  scheduleLive: () => void;
  onPostHeight: (id: string, height: number) => void;
};

export const createPlayerSession = ({
  root,
  getItems,
  getFrame,
  getPointed,
  interact,
  scheduleLive,
  onPostHeight,
}: PlayerSessionOptions) => {
  const states = new Map<string, number>();
  /**
   * Not limited like sites are, as Excalidraw's aren't: a site's embeds all
   * run in one process, however many there are.
   */
  const live = new Set<string>();
  /** Players to play as soon as they are ready. */
  const playWhenReady = new Set<string>();

  let pressedAt = { clientX: 0, clientY: 0 };
  let dragged = false;
  let activatedAt = 0;
  let openTimer: ReturnType<typeof setTimeout> | undefined;

  const getPlayer = (id: string) =>
    getItemPlayer(getItems().find((item) => item.id === id)?.data);

  const handleMessage = (event: MessageEvent<unknown>) => {
    const message = readPlayerMessage(event);
    const postHeight = readPostHeight(event);
    if (!message && postHeight === null) return;
    const id = getItems().find(
      (item) => getFrame(item.id)?.contentWindow === event.source,
    )?.id;
    const frame = id && getFrame(id);
    if (!id || !frame) return;
    const { provider } = getPlayer(id) ?? {};
    if (provider === "x" && postHeight !== null) onPostHeight(id, postHeight);
    if (provider !== "youtube" || !message) return;
    if (message.ready && playWhenReady.delete(id))
      commandPlayer(frame, "playVideo");
    if (message.state === undefined) return;
    states.set(id, message.state);
  };

  const toggle = (id: string) => {
    const player = getPlayer(id);
    if (!player) return;
    live.add(id);
    if (player.provider !== "youtube") return;
    const state = states.get(id);
    const frame = getFrame(id);
    // It reports its state once it is ready.
    if (!frame || state === undefined) playWhenReady.add(id);
    else commandPlayer(frame, isPlaying(state) ? "pauseVideo" : "playVideo");
  };

  const hideHint = () => setCanvasPlayerHintId("");

  const cancelOpening = () => {
    clearTimeout(openTimer);
    openTimer = undefined;
  };

  const handlePress = ({ clientX, clientY }: PointerEvent) => {
    // Pressed elsewhere before it opened.
    cancelOpening();
    pressedAt = { clientX, clientY };
    dragged = false;
  };

  /**
   * The player a click would use, as in Excalidraw: the topmost thing under
   * the pointer, in its middle third, and not one that is used already.
   */
  const getHintId = (event: PointerEvent) => {
    const { altKey, shiftKey, metaKey, ctrlKey } = event;
    if (altKey || shiftKey || metaKey || ctrlKey) return "";
    // Opening, or open: hovered and used exclude each other.
    if (openTimer !== undefined || $canvasInteractiveId.get()) return "";
    const pointed = getPointed(event);
    if (!pointed) return "";
    const { element, x, y } = pointed;
    if (!getItemPlayer(toCanvasItem(element))) return "";
    const isMiddle =
      Math.abs(x - element.x - element.width / 2) <= element.width / 6 &&
      Math.abs(y - element.y - element.height / 2) <= element.height / 6;
    return isMiddle ? element.id : "";
  };

  root.addEventListener("pointerdown", handlePress, true);
  window.addEventListener("message", handleMessage);

  return {
    toggle,
    hideHint,
    cancelOpening,
    /** Whether it is live: from when it is first wanted, for good. */
    isLive: (id: string, wanted: boolean) => {
      if (!getPlayer(id)) return false;
      if (wanted) live.add(id);
      return live.has(id);
    },
    /** A click on a player's middle. */
    handleClick: (id: string) => {
      // Excalidraw counts a quick drag as a click.
      if (dragged) return;
      // The second click of a double click, which opened it already.
      if (Date.now() - activatedAt < OPEN_DELAY_MS) return;
      activatedAt = Date.now();
      toggle(id);
      scheduleLive();
      cancelOpening();
      hideHint();
      openTimer = setTimeout(() => interact(id), OPEN_DELAY_MS);
    },
    handlePointerMove: (event: PointerEvent) => {
      if (event.buttons === 0) {
        setCanvasPlayerHintId(getHintId(event));
        return;
      }
      hideHint();
      dragged ||=
        Math.hypot(
          event.clientX - pressedAt.clientX,
          event.clientY - pressedAt.clientY,
        ) > DRAG_DISTANCE;
    },
    handleLoad: (id: string, frame: HTMLIFrameElement) => {
      states.delete(id);
      if (getPlayer(id)?.provider === "youtube") listenToPlayer(frame, id);
    },
    destroy: () => {
      cancelOpening();
      root.removeEventListener("pointerdown", handlePress, true);
      window.removeEventListener("message", handleMessage);
    },
  };
};
