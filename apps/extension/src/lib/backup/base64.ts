import { sniffImageType } from "@/lib/media/encode";

/** A blob's bytes as plain base64 (no `data:` prefix). */
export const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      resolve(dataUrl.slice(dataUrl.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/**
 * Bytes from base64 (a `data:` URL is accepted too), typed by their
 * signature since export files keep only the bytes. Throws when the text
 * isn't base64.
 */
export const base64ToBlob = (value: string) => {
  const comma = value.startsWith("data:") ? value.indexOf(",") + 1 : 0;
  const binary = atob(value.slice(comma).replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1)
    bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: sniffImageType(bytes) });
};

/** Size of `bytes` once base64-encoded. */
export const base64Length = (bytes: number) => Math.ceil(bytes / 3) * 4;
