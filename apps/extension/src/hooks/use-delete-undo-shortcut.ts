import { useEffect } from "react";
import { hasPendingDeleteUndo, undoLastDelete } from "@/lib/undo";
import { isMac } from "@/lib/platform";

export const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(target.closest("[contenteditable='true']"));
};

export const useDeleteUndoShortcut = () => {
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- listens for the undo shortcut on the window
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modifier = isMac ? event.metaKey : event.ctrlKey;
      if (event.key !== "z" && event.key !== "Z") return;
      if (!modifier || event.shiftKey || event.altKey) return;
      // The canvas undoes its own edits; one press must not undo both.
      if (event.defaultPrevented) return;
      if (
        isEditableTarget(event.target) ||
        isEditableTarget(document.activeElement)
      )
        return;
      if (!hasPendingDeleteUndo()) return;
      event.preventDefault();
      void undoLastDelete();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
};
