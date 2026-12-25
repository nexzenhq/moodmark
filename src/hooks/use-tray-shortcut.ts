import { useEffect } from "react";
import { isEditableTarget } from "@/hooks/use-delete-undo-shortcut";
import {
  $canvasController,
  $canvasTrayOpen,
  setCanvasTrayOpen,
} from "@/stores/canvas";

/**
 * Menus and dialogs use letters themselves, e.g. to jump to an item.
 * Excalidraw's right-click menu leaves the focus on the canvas.
 */
const isInOverlay = (target: EventTarget | null) =>
  document.querySelector(".moodmark-canvas .context-menu") !== null ||
  (target instanceof Element &&
    target.closest("[role='menu'], [role='dialog']") !== null);

/** Shift+I opens and closes the tray, except while typing. */
export const useTrayShortcut = () => {
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- listens for the tray shortcut on the window
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "KeyI" || !event.shiftKey || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // The canvas's own text field is a textarea, so it counts as typing.
      if (event.isComposing || isEditableTarget(event.target)) return;
      if (isInOverlay(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      const open = !$canvasTrayOpen.get();
      setCanvasTrayOpen(open);
      if (!open) $canvasController.get()?.focus();
    };

    // Ahead of Excalidraw's own shortcuts.
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, []);
};
