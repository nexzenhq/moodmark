import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Heart, Plus, Search, X } from "lucide-react";
import { InteractivePill } from "@/components/interactive-pill";
import { badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addTag, removeTag, renameTag } from "@/lib/bookmarks/storage";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  findCanonicalTag,
  hasTag,
  replaceTagName,
  tagsMatch,
  toggleTag,
} from "@/lib/bookmarks/tags";
import { cn } from "@/lib/utils";

type TagPickerProps = {
  allTags: string[];
  /** Re-reads the tag vocabulary after a change and returns it. */
  refreshTags: () => Promise<string[]>;
  selectedTags: string[];
  onSelectedTagsChange: Dispatch<SetStateAction<string[]>>;
  favourite: boolean;
  onFavouriteChange: (favourite: boolean) => void;
  /** Hide the favourite toggle until the saved state is known. */
  showFavourite?: boolean;
  onError: (message: string, cause: unknown) => void;
  className?: string;
};

/**
 * Favourite toggle, the tag vocabulary as pills (right-click to rename or
 * delete), and a field to add a tag. Shared by the popup and save window.
 */
export const TagPicker = ({
  allTags,
  refreshTags,
  selectedTags,
  onSelectedTagsChange,
  favourite,
  onFavouriteChange,
  showFavourite = true,
  onError,
  className,
}: TagPickerProps) => {
  const [customTag, setCustomTag] = useState("");
  const [editingTag, setEditingTag] = useState<string | null>(null);

  const pillsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The add field doubles as a search: matching pills are outlined, the rest fade.
  const query = customTag.trim().toLowerCase();
  const matches = (tag: string) => tag.toLowerCase().includes(query);

  // Bring the first match into view, since the pill list scrolls.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- scrolls the first matching pill into view in the DOM
  useEffect(() => {
    if (!query) return;
    pillsRef.current
      ?.querySelector("[data-match]")
      ?.scrollIntoView({ block: "nearest" });
  }, [query]);

  const clearSearch = () => {
    setCustomTag("");
    inputRef.current?.focus();
  };

  const handleTagToggle = (tag: string) => {
    onSelectedTagsChange((tags) => toggleTag(tags, tag));
  };

  const handleDeleteTag = async (tag: string) => {
    try {
      await removeTag(tag);
      await refreshTags();
      onSelectedTagsChange((tags) => tags.filter((t) => !tagsMatch(t, tag)));
      if (editingTag === tag) setEditingTag(null);
    } catch (cause) {
      onError(`Could not delete the "${tag}" tag.`, cause);
    }
  };

  const handleRenameTag = async (from: string, to: string) => {
    const next = to.trim();
    if (!next || next === from) {
      setEditingTag(null);
      return;
    }
    try {
      await renameTag(from, next);
      await refreshTags();
      onSelectedTagsChange((tags) =>
        hasTag(tags, from) ? replaceTagName(tags, from, next) : tags,
      );
      setEditingTag(null);
    } catch (cause) {
      onError(`Could not rename the "${from}" tag.`, cause);
    }
  };

  const handleAddTag = async () => {
    const tag = customTag.trim();
    if (!tag) return;
    try {
      await addTag(tag);
      const vocabulary = await refreshTags();
      const canonical = findCanonicalTag(vocabulary, tag) ?? tag;
      onSelectedTagsChange((tags) =>
        hasTag(tags, canonical) ? tags : [...tags, canonical],
      );
      setCustomTag("");
    } catch (cause) {
      onError(`Could not add the "${tag}" tag.`, cause);
    }
  };

  return (
    <div className={cn("mb-2 flex flex-col gap-0.5", className)}>
      <ScrollArea className="w-full shrink-0 **:data-[slot=scroll-area-viewport]:max-h-34 **:data-[slot=scroll-area-viewport]:scroll-fade **:data-[slot=scroll-area-viewport]:[--scroll-fade-reveal:--spacing(6)]">
        <div ref={pillsRef} className="flex flex-wrap gap-1 pr-3 pb-2">
          {showFavourite ? (
            <button
              type="button"
              onClick={() => onFavouriteChange(!favourite)}
              aria-pressed={favourite}
              title={favourite ? "Remove from favourites" : "Mark as favourite"}
              className={cn(
                badgeVariants({ variant: favourite ? "default" : "secondary" }),
                "px-3 [&>svg]:size-3!",
                favourite && "px-[13px] font-bold",
              )}
            >
              <Heart className={cn(favourite && "fill-current")} />
              <span className="sr-only">Favourite</span>
            </button>
          ) : null}
          {allTags.map((tag) => (
            <InteractivePill
              key={tag}
              tag={tag}
              selected={selectedTags.includes(tag)}
              editing={editingTag === tag}
              onClick={() => handleTagToggle(tag)}
              onEdit={() => setEditingTag(tag)}
              onDelete={() => void handleDeleteTag(tag)}
              onRename={(next) => void handleRenameTag(tag, next)}
              onCancelEdit={() => setEditingTag(null)}
              highlight={query && matches(tag) ? query : undefined}
              dimmed={Boolean(query) && !matches(tag)}
            />
          ))}
        </div>
      </ScrollArea>
      <div className="flex gap-1">
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-secondary-foreground/60"
          />
          <Input
            ref={inputRef}
            className="pr-8 pl-7"
            aria-label="Search or add a tag"
            placeholder="Search or add a tag"
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleAddTag();
              else if (e.key === "Escape" && customTag) {
                e.preventDefault();
                setCustomTag("");
              }
            }}
          />
          {customTag ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear"
              title="Clear"
              className="absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-secondary-foreground/60 transition-colors hover:text-secondary-foreground"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
        <Button
          size="icon"
          className="size-8"
          onClick={() => void handleAddTag()}
          aria-label="Add new tag"
          title="Add new tag"
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
};
