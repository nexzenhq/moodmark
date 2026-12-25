import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
} from "react";

/** The pointer must rest on a card this long, so passing over it loads nothing. */
const HOVER_DELAY_MS = 300;
/** A live site unloads after the pointer and focus have been away this long. */
const IDLE_UNLOAD_MS = 60_000;
/** A live site unloads after it has been out of the viewport this long. */
const OFFSCREEN_UNLOAD_MS = 30_000;

const SCROLL_ROOT_SELECTOR = "[data-slot='scroll-area-viewport']";

type VisibilityListener = (visible: boolean) => void;

/** One observer per scroll root, shared by every card. */
const observers = new Map<Element | null, IntersectionObserver>();
const visibilityListeners = new Map<Element, VisibilityListener>();

const handleIntersections = (entries: IntersectionObserverEntry[]) => {
  for (const entry of entries) {
    visibilityListeners.get(entry.target)?.(entry.isIntersecting);
  }
};

const observeVisibility = (element: Element, listener: VisibilityListener) => {
  const root = element.closest(SCROLL_ROOT_SELECTOR);
  let observer = observers.get(root);
  if (!observer) {
    observer = new IntersectionObserver(handleIntersections, { root });
    observers.set(root, observer);
  }
  visibilityListeners.set(element, listener);
  observer.observe(element);

  return () => {
    observer.unobserve(element);
    visibilityListeners.delete(element);
  };
};

type Timers = {
  hover?: ReturnType<typeof setTimeout>;
  idle?: ReturnType<typeof setTimeout>;
  offscreen?: ReturnType<typeof setTimeout>;
};

/**
 * Preview mode's rules for when a card's live site is loaded: after a short
 * hover or on keyboard focus. It unloads once the card has been left alone,
 * or out of view, for a while.
 *
 * Spread `handlers` and `ref` on the card. `live` says whether to load it.
 */
export const useOnDemandSite = (enabled: boolean) => {
  const [live, setLive] = useState(false);
  const [wasEnabled, setWasEnabled] = useState(enabled);
  const liveRef = useRef(false);
  const timers = useRef<Timers>({});
  /** Whether the pointer is over the card, and whether focus is inside it. */
  const presence = useRef({ hovered: false, focused: false });

  // Leaving preview mode drops the hover site, so coming back starts clean.
  if (wasEnabled !== enabled) {
    setWasEnabled(enabled);
    if (!enabled) setLive(false);
  }
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- keeps the live flag current for timers that outlive the render
  useLayoutEffect(() => {
    liveRef.current = enabled && live;
  });

  const clear = (name: keyof Timers) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = undefined;
  };

  const update = useCallback((next: boolean) => {
    liveRef.current = next;
    setLive(next);
  }, []);

  const load = () => {
    clear("idle");
    clear("offscreen");
    update(true);
  };

  const scheduleUnload = (name: "idle" | "offscreen", delay: number) => {
    if (!liveRef.current || timers.current[name] != null) return;
    timers.current[name] = setTimeout(() => {
      timers.current[name] = undefined;
      update(false);
    }, delay);
  };

  const handlePointerEnter = () => {
    presence.current.hovered = true;
    if (!enabled) return;
    clear("idle");
    if (liveRef.current || timers.current.hover != null) return;
    timers.current.hover = setTimeout(() => {
      timers.current.hover = undefined;
      load();
    }, HOVER_DELAY_MS);
  };

  const handlePointerLeave = () => {
    presence.current.hovered = false;
    clear("hover");
    if (!presence.current.focused) scheduleUnload("idle", IDLE_UNLOAD_MS);
  };

  const handleFocus = () => {
    presence.current.focused = true;
    if (enabled) load();
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    // Moving focus between the card's own buttons is still using it.
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    presence.current.focused = false;
    if (!presence.current.hovered) scheduleUnload("idle", IDLE_UNLOAD_MS);
  };

  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const stopObserving = observeVisibility(element, (visible) => {
      if (visible) clear("offscreen");
      else scheduleUnload("offscreen", OFFSCREEN_UNLOAD_MS);
    });
    const currentTimers = timers.current;

    return () => {
      stopObserving();
      clearTimeout(currentTimers.hover);
      clearTimeout(currentTimers.idle);
      clearTimeout(currentTimers.offscreen);
      timers.current = {};
    };
    // Timers and setters are stable refs; the observer lives as long as the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    live: enabled && live,
    ref,
    handlers: {
      onPointerEnter: handlePointerEnter,
      onPointerLeave: handlePointerLeave,
      onFocus: handleFocus,
      onBlur: handleBlur,
    },
  };
};
