/**
 * Hands a right-clicked image or video from the background worker to the
 * save window. The draft goes in `storage.session` keyed by id and only the
 * id goes in the window's URL (`?media=<id>`), since a `data:` URL can be
 * megabytes long. Bytes that must be stored (`data:` and `blob:` images) are
 * put in IndexedDB under the same id, which becomes the saved item's id.
 */
import { storage } from "#imports";
import type { MediaKind } from "@/types";

export type MediaDraft = {
  id: string;
  kind: MediaKind;
  /** A web link to the file; "" when there is none (blob:, data:). */
  url: string;
  pageUrl?: string;
  posterUrl?: string;
  /** Suggested title: the element's alt or title text. */
  title: string;
  width?: number;
  height?: number;
  /** The bytes are already in IndexedDB under `id`. */
  hasBytes: boolean;
  /** Why the source link was dropped, to tell the user. */
  note?: string;
};

const draftKey = (id: string) => `session:moodmark_media_draft_${id}` as const;

export const saveMediaDraft = (draft: MediaDraft) =>
  storage.setItem(draftKey(draft.id), draft);

export const getMediaDraft = (id: string) =>
  storage.getItem<MediaDraft>(draftKey(id));

export const removeMediaDraft = (id: string) =>
  storage.removeItem(draftKey(id));
