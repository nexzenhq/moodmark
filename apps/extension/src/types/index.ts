export type PageMetadata = {
  title: string;
  description: string;
  ogImage: string;
  favicon: string;
};
export type Bookmark = PageMetadata & {
  id: string; // uuid or url hash
  url: string;
  tags: string[];
  createdAt: number;
  favourite: boolean;
};

export type MediaKind = "image" | "video";

export type MediaItem = {
  id: string;
  kind: MediaKind;
  /** Source URL; empty for pasted screenshots and blob: videos. */
  url: string;
  /** The page the media was found on. */
  pageUrl?: string;
  /** Videos: the `<video poster>` image. */
  posterUrl?: string;
  title: string;
  tags: string[];
  favourite: boolean;
  /** The bytes are kept in IndexedDB (see `lib/media/blobs.ts`). */
  stored: boolean;
  width?: number;
  height?: number;
  createdAt: number;
};
