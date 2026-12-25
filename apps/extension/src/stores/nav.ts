import { atom } from "nanostores";

/** Matches popover `duration-100` plus a little flush time. */
const SELECT_MENU_CLOSE_MS = 150;

export const $selectMenuOpen = atom(false);

export const setSelectMenuOpen = (open: boolean) => {
  $selectMenuOpen.set(open);
};

let pendingAction: (() => void) | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

/** Run `action` now, or after the select popover finishes closing. */
export const afterSelectMenuClose = (action: () => void) => {
  if (!$selectMenuOpen.get() && closeTimer == null) {
    action();
    return;
  }

  $selectMenuOpen.set(false);
  pendingAction = action;

  if (closeTimer != null) return;

  closeTimer = setTimeout(() => {
    closeTimer = undefined;
    const next = pendingAction;
    pendingAction = undefined;
    next?.();
  }, SELECT_MENU_CLOSE_MS);
};
