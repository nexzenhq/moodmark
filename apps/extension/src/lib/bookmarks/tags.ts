/** Tags compare case- and whitespace-insensitively; this is the comparison key. */
export const tagKey = (tag: string) => tag.trim().toLowerCase();

// Tag lists can come from storage or imported files, so tolerate non-strings.
const cleanTag = (tag: unknown) => (typeof tag === "string" ? tag.trim() : "");

export const tagsMatch = (a: string, b: string) => {
  const key = tagKey(a);
  return key !== "" && key === tagKey(b);
};

export const findCanonicalTag = (tags: readonly string[], tag: string) => {
  const key = tagKey(tag);
  if (!key) return undefined;
  return tags.find((existing) => tagKey(existing) === key);
};

export const hasTag = (tags: readonly string[], tag: string) =>
  tags.some((item) => tagsMatch(item, tag));

/** Exact, order-sensitive equality — used to skip no-op storage writes. */
export const sameTagList = (
  left: readonly string[],
  right: readonly string[],
) =>
  left.length === right.length &&
  left.every((tag, index) => tag === right[index]);

export const dedupeTags = (tags: readonly string[]) => {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const tag of tags) {
    const trimmed = cleanTag(tag);
    const key = tagKey(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    next.push(trimmed);
  }
  return next;
};

export const mergeVocabulary = (
  vocabulary: readonly string[],
  tags: readonly string[],
) => {
  const next = dedupeTags(vocabulary);
  for (const tag of tags) {
    const trimmed = cleanTag(tag);
    if (!trimmed || findCanonicalTag(next, trimmed)) continue;
    next.push(trimmed);
  }
  return next;
};

export const canonicalizeTags = (
  tags: readonly string[],
  vocabulary: readonly string[] = [],
) => {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const tag of tags) {
    const trimmed = cleanTag(tag);
    const key = tagKey(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    next.push(findCanonicalTag(vocabulary, trimmed) ?? trimmed);
  }
  return next;
};

export const replaceTagName = (
  list: readonly string[],
  from: string,
  to: string,
) => dedupeTags(list.map((tag) => (tagsMatch(tag, from) ? to : tag)));

export const toggleTag = (
  tags: readonly string[],
  tag: string,
  vocabulary: readonly string[] = [],
) => {
  if (hasTag(tags, tag)) return tags.filter((item) => !tagsMatch(item, tag));
  const next = tag.trim();
  if (!next) return [...tags];
  return [...tags, findCanonicalTag(vocabulary, next) ?? next];
};
