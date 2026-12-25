import {
  useState,
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
} from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { findCanonicalTag, hasTag } from "@/lib/bookmarks/tags";

type TagEditorProps = {
  tags: string[];
  onTagsChange: Dispatch<SetStateAction<string[]>>;
  /** The vocabulary, offered as one-click additions. */
  allTags: string[];
};

/** The edit drawers' tag field: chosen tags, a custom tag input, and suggestions. */
export const TagEditor = ({ tags, onTagsChange, allTags }: TagEditorProps) => {
  const [tagInput, setTagInput] = useState("");
  const availableTags = allTags.filter((tag) => !hasTag(tags, tag));

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (tag && !hasTag(tags, tag)) {
      // Reuse the existing spelling, e.g. typing "design" picks "Design".
      onTagsChange((current) => [
        ...current,
        findCanonicalTag(allTags, tag) ?? tag,
      ]);
    }
    setTagInput("");
  };

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" && event.key !== ",") return;
    if (!tagInput.trim()) return;
    event.preventDefault();
    handleAddTag();
  };

  return (
    <FieldSet>
      <FieldLegend variant="label">Tags</FieldLegend>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <Badge key={tag}>
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag} tag`}
                onClick={() =>
                  onTagsChange((current) =>
                    current.filter((item) => item !== tag),
                  )
                }
              >
                <X className="size-3.5" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <InputGroup className="h-8 border-transparent bg-secondary/70 has-[[data-slot=input-group-control]:focus-visible]:border-transparent has-[[data-slot=input-group-control]:focus-visible]:bg-secondary/85 has-[[data-slot=input-group-control]:focus-visible]:ring-0 dark:bg-input/50 dark:has-[[data-slot=input-group-control]:focus-visible]:bg-secondary/70">
        <InputGroupInput
          className="focus-visible:bg-transparent dark:focus-visible:bg-transparent"
          value={tagInput}
          onChange={(event) => setTagInput(event.target.value)}
          onKeyDown={handleTagKeyDown}
          placeholder="Add custom tag"
          aria-label="Add custom tag"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            variant="default"
            onClick={handleAddTag}
            disabled={!tagInput.trim()}
          >
            Add
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {availableTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {availableTags.map((tag) => (
            <Badge key={tag} variant="secondary" asChild>
              <button
                type="button"
                onClick={() => onTagsChange((current) => [...current, tag])}
              >
                + {tag}
              </button>
            </Badge>
          ))}
        </div>
      )}
    </FieldSet>
  );
};
