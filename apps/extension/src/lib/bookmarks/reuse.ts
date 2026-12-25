import { sameTagList } from "@/lib/bookmarks/tags";
import type { Bookmark } from "@/types";

const sameBookmark = (left: Bookmark, right: Bookmark) =>
  left.id === right.id &&
  left.url === right.url &&
  left.title === right.title &&
  left.description === right.description &&
  left.ogImage === right.ogImage &&
  left.favicon === right.favicon &&
  left.favourite === right.favourite &&
  left.createdAt === right.createdAt &&
  sameTagList(left.tags, right.tags);

/**
 * Storage reads return fresh objects every time. Keeping the previous object
 * for bookmarks that did not change lets memoized cards skip re-rendering,
 * and returning the previous list skips the update altogether.
 */
export const reuseUnchangedBookmarks = (
  previous: Bookmark[],
  next: Bookmark[],
): Bookmark[] => {
  if (previous.length === 0) return next;

  const previousById = new Map(
    previous.map((bookmark) => [bookmark.id, bookmark]),
  );
  let changed = previous.length !== next.length;

  const merged = next.map((bookmark, index) => {
    const existing = previousById.get(bookmark.id);
    const reused =
      existing && sameBookmark(existing, bookmark) ? existing : bookmark;
    if (reused !== previous[index]) changed = true;
    return reused;
  });

  return changed ? merged : previous;
};
