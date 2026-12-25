const REFETCH_TIMEOUT_MS = 5_000;

/**
 * Fetched the way the page itself does. A CORS response and a plain one can
 * differ, and the wrong one in the cache would break the site.
 */
const refetch = (element: HTMLScriptElement | HTMLLinkElement) => {
  const url = element instanceof HTMLScriptElement ? element.src : element.href;
  const isCors =
    element.crossOrigin !== null ||
    (element instanceof HTMLScriptElement
      ? element.type === "module"
      : element.relList.contains("modulepreload"));
  return fetch(url, {
    cache: "reload",
    mode: isCors ? "cors" : "no-cors",
    credentials:
      isCors && element.crossOrigin !== "use-credentials"
        ? "same-origin"
        : "include",
    signal: AbortSignal.timeout(REFETCH_TIMEOUT_MS),
  }).then((response) => response.arrayBuffer());
};

/**
 * Like the browser's hard reload, which scripts can't ask for: a plain reload
 * keeps cached styles and scripts, so those are fetched anew first.
 */
export const hardReload = async () => {
  const elements = document.querySelectorAll<
    HTMLScriptElement | HTMLLinkElement
  >(
    "script[src], link[rel~='stylesheet'][href], link[rel~='modulepreload'][href]",
  );
  await Promise.allSettled([...elements].map(refetch));
  location.reload();
};
