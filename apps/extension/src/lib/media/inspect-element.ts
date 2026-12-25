export type InspectedMedia = {
  title: string;
  posterUrl: string;
  width: number;
  height: number;
  /** A `blob:` image read in the page, as a data URL. */
  dataUrl: string;
};

/**
 * Injected into the frame that was right-clicked. Finds the image or video
 * whose `currentSrc` (or `src`) is the clicked URL and reads what the
 * context menu doesn't give: poster, size, alt text, and the bytes of a
 * `blob:` image, which only that page can read.
 *
 * Runs in the page, so it must be self-contained: no imports or closures.
 */
export const inspectMediaElement = async (
  srcUrl: string,
  kind: "image" | "video",
  maxBytes: number,
): Promise<InspectedMedia> => {
  const result: InspectedMedia = {
    title: "",
    posterUrl: "",
    width: 0,
    height: 0,
    dataUrl: "",
  };
  const selector = kind === "video" ? "video" : "img";
  const elements = Array.from(
    document.querySelectorAll<HTMLImageElement | HTMLVideoElement>(selector),
  );
  const element =
    elements.find((candidate) => candidate.currentSrc === srcUrl) ??
    elements.find((candidate) => candidate.src === srcUrl) ??
    (kind === "video"
      ? elements.find((candidate) =>
          Array.from(candidate.querySelectorAll("source")).some(
            (source) => source.src === srcUrl,
          ),
        )
      : undefined);
  if (!element) return result;

  result.title = (
    element.getAttribute("alt") ||
    element.getAttribute("title") ||
    element.getAttribute("aria-label") ||
    ""
  ).trim();

  if (element instanceof HTMLVideoElement) {
    result.posterUrl = element.poster;
    result.width = element.videoWidth;
    result.height = element.videoHeight;
    return result;
  }

  result.width = element.naturalWidth;
  result.height = element.naturalHeight;
  if (!srcUrl.startsWith("blob:")) return result;

  try {
    const blob = await (await fetch(srcUrl)).blob();
    if (blob.size > maxBytes) return result;
    result.dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    // The page revoked the blob; the save window says so.
  }
  return result;
};
