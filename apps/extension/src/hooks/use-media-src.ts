import { useEffect, useState } from "react";
import { acquireMediaUrl, releaseMediaUrl } from "@/lib/media/blobs";
import type { MediaItem } from "@/types";

/**
 * What an `<img>` or `<video>` should load for the item: an object URL for
 * stored bytes, made only while `active`, else the source URL.
 * `undefined` while stored bytes are being read; "" when there is nothing.
 */
export const useMediaSrc = (item: MediaItem, active: boolean) => {
  const [objectUrl, setObjectUrl] = useState<{ id: string; url: string }>();
  const { id, stored } = item;

  // The object URL is an external resource tied to this component being on
  // screen, so it is acquired and released with it.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- acquires and releases a blob object URL
  useEffect(() => {
    if (!stored || !active) return;
    let current = true;
    void acquireMediaUrl(id).then((url) => {
      if (current) setObjectUrl({ id, url: url ?? "" });
    });
    return () => {
      current = false;
      releaseMediaUrl(id);
    };
  }, [id, stored, active]);

  if (!stored) return item.url;
  if (objectUrl?.id !== id) return undefined;
  // The bytes are gone (e.g. cleared elsewhere): fall back to the link.
  return objectUrl.url || item.url;
};
