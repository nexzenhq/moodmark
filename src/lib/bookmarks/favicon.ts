export const isUsableFaviconUrl = (value?: string): value is string => {
  const url = value?.trim() ?? "";
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:image/")
  );
};

export const getFaviconUrl = (
  pageUrl: string,
  storedFavicon?: string,
  size = 32,
): string | null => {
  if (isUsableFaviconUrl(storedFavicon)) return storedFavicon.trim();

  try {
    const { hostname, protocol } = new URL(pageUrl);
    if ((protocol !== "http:" && protocol !== "https:") || !hostname) {
      return null;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=${size}`;
  } catch {
    return null;
  }
};
