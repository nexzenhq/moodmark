/**
 * Prepares an image's bytes for storing.
 *
 * - Animated GIF/WebP and SVG are kept as they are.
 * - Anything over `MAX_SIDE` on either side is always scaled down.
 * - Otherwise it is re-encoded to WebP, and the WebP is kept only when it is
 *   at least `MIN_SAVING` smaller than the original.
 * - Nothing over `MAX_STORED_BYTES` is stored.
 */
export const MAX_STORED_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 2560;
const WEBP_QUALITY = 0.9;
const MIN_SAVING = 0.1;

export class MediaTooLargeError extends Error {
  constructor(bytes: number) {
    super(
      `The image is ${formatBytes(bytes)}; images over ${formatBytes(MAX_STORED_BYTES)} can't be stored.`,
    );
    this.name = "MediaTooLargeError";
  }
}

export type PreparedImage = {
  blob: Blob;
  width?: number;
  height?: number;
};

export const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const latin1 = new TextDecoder("latin1");

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  latin1.decode(bytes.subarray(start, start + length));

/** More than one frame: two graphic control extensions, or a loop block. */
const isAnimatedGif = (bytes: Uint8Array) => {
  if (ascii(bytes, 0, 4) !== "GIF8") return false;
  if (ascii(bytes, 0, bytes.length).includes("NETSCAPE2.0")) return true;
  let frames = 0;
  for (let index = 0; index < bytes.length - 1; index += 1) {
    if (bytes[index] === 0x21 && bytes[index + 1] === 0xf9) frames += 1;
    if (frames > 1) return true;
  }
  return false;
};

/** An extended WebP header with the animation flag, or an ANIM chunk. */
const isAnimatedWebp = (bytes: Uint8Array) => {
  if (ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 4) !== "WEBP")
    return false;
  if (ascii(bytes, 12, 4) === "VP8X" && ((bytes[20] ?? 0) & 0x02) !== 0)
    return true;
  return ascii(bytes, 12, Math.min(bytes.length - 12, 4096)).includes("ANIM");
};

const isSvg = (blob: Blob, bytes: Uint8Array) => {
  if (blob.type === "image/svg+xml") return true;
  const head = ascii(bytes, 0, Math.min(bytes.length, 512)).trimStart();
  return (
    head.startsWith("<svg") ||
    (head.startsWith("<?xml") && head.includes("<svg"))
  );
};

/** Kept byte for byte: re-encoding would lose the animation or the vectors. */
const mustKeepOriginal = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return isSvg(blob, bytes) || isAnimatedGif(bytes) || isAnimatedWebp(bytes);
};

/** The byte signature's type, for blobs whose type is missing or generic. */
export const sniffImageType = (bytes: Uint8Array) => {
  if (bytes[0] === 0x89 && ascii(bytes, 1, 3) === "PNG") return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "image/jpeg";
  if (ascii(bytes, 0, 4) === "GIF8") return "image/gif";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP")
    return "image/webp";
  if (ascii(bytes, 4, 8) === "ftypavif") return "image/avif";
  if (ascii(bytes, 0, 2) === "BM") return "image/bmp";
  const head = ascii(bytes, 0, Math.min(bytes.length, 512)).trimStart();
  if (head.startsWith("<svg") || head.startsWith("<?xml"))
    return "image/svg+xml";
  return "";
};

/**
 * The bitmap drawn at the given size and encoded as WebP. A browser without
 * a WebP encoder returns PNG instead; the caller decides if that is useful.
 */
const encodeWebp = async (
  bitmap: ImageBitmap,
  width: number,
  height: number,
) => {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas.convertToBlob({ type: "image/webp", quality: WEBP_QUALITY });
};

const checkSize = (prepared: PreparedImage) => {
  if (prepared.blob.size > MAX_STORED_BYTES)
    throw new MediaTooLargeError(prepared.blob.size);
  return prepared;
};

export const prepareImageForStorage = async (
  blob: Blob,
): Promise<PreparedImage> => {
  if (await mustKeepOriginal(blob)) return checkSize({ blob });

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    // A format this browser can't decode (e.g. HEIC); keep it as is.
    return checkSize({ blob });
  }

  try {
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const encoded = await encodeWebp(bitmap, targetWidth, targetHeight).catch(
      () => undefined,
    );

    if (scale < 1 && encoded) {
      // Too big to keep; the downscaled copy is used whatever its size.
      return checkSize({
        blob: encoded,
        width: targetWidth,
        height: targetHeight,
      });
    }

    const isWebp = encoded?.type === "image/webp";
    if (encoded && isWebp && encoded.size <= blob.size * (1 - MIN_SAVING))
      return checkSize({ blob: encoded, width, height });
    return checkSize({ blob, width, height });
  } finally {
    bitmap.close();
  }
};

/** Natural size of an image blob, when the browser can decode it. */
export const readImageSize = async (blob: Blob) => {
  try {
    const bitmap = await createImageBitmap(blob);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return {};
  }
};

/** The bytes behind a `data:` URL. */
export const dataUrlToBlob = async (dataUrl: string) =>
  (await fetch(dataUrl)).blob();
