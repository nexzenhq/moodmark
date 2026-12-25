import { useEffect, useEffectEvent, useState } from "react";

/**
 * Runs `onChange` when any of the given `storage.local` keys change, from
 * this document or another extension context (popup, another tab).
 * Pass a module-level `keys` array so the listener is not re-registered.
 */
export const useStorageChange = (
  keys: readonly string[],
  onChange: () => void,
) => {
  const handleChange = useEffectEvent(onChange);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- subscribes to extension storage changes
  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: Browser.storage.StorageChange },
      area: string,
    ) => {
      if (area !== "local") return;
      if (keys.some((key) => key in changes)) handleChange();
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => browser.storage.onChanged.removeListener(handleStorageChange);
  }, [keys]);
};

/** A counter that increases whenever any of the given keys change. */
export const useStorageRevision = (keys: readonly string[]) => {
  const [revision, setRevision] = useState(0);
  useStorageChange(keys, () => setRevision((current) => current + 1));
  return revision;
};
