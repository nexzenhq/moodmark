import { useEffect, useRef, useState } from "react";
import { Pencil, Trash } from "lucide-react";
import { badgeVariants } from "@/components/ui/badge";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";

type InteractivePillProps = {
  tag: string;
  selected: boolean;
  editing: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRename: (next: string) => void;
  onCancelEdit: () => void;
  /** Search text to mark inside the tag; the pill is outlined when it matches. */
  highlight?: string;
  /** Fades the pill, e.g. when it does not match the current search. */
  dimmed?: boolean;
};

/** Wraps the first case-insensitive occurrence of `query` in a <mark>. */
const renderHighlighted = (tag: string, query?: string) => {
  const index = query ? tag.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (!query || index < 0) return tag;
  const end = index + query.length;
  // One span, so the badge's flex gap does not split the word apart.
  return (
    <span>
      {tag.slice(0, index)}
      <mark className="bg-transparent text-inherit underline decoration-1 underline-offset-2">
        {tag.slice(index, end)}
      </mark>
      {tag.slice(end)}
    </span>
  );
};

export const InteractivePill = ({
  tag,
  selected,
  editing,
  onClick,
  onEdit,
  onDelete,
  onRename,
  onCancelEdit,
  highlight,
  dimmed = false,
}: InteractivePillProps) => {
  const [draft, setDraft] = useState(tag);
  const [menuOpen, setMenuOpen] = useState(false);
  const skipCloseFocusRef = useRef(false);
  const ignoreBlurRef = useRef(false);

  const [previous, setPrevious] = useState({ tag, editing });

  if (previous.tag !== tag || previous.editing !== editing) {
    setPrevious({ tag, editing });
    setDraft(tag);
    setMenuOpen(false);
  }

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- a new tag or edit session must forget a blur that was ignored for the previous one
  useEffect(() => {
    ignoreBlurRef.current = false;
  }, [tag, editing]);

  const commitRename = () => {
    const next = draft.trim();
    if (!next || next === tag) {
      onCancelEdit();
      return;
    }
    onRename(next);
  };

  if (editing) {
    return (
      <span
        className={cn(
          badgeVariants({ variant: selected ? "default" : "secondary" }),
          "min-w-8 cursor-text text-[11px]",
          selected && "font-bold",
        )}
      >
        <span className="relative inline-block">
          <span aria-hidden className="invisible whitespace-pre">
            {draft || " "}
          </span>
          <input
            autoFocus
            aria-label={`Rename tag ${tag}`}
            value={draft}
            className="leading-inherit absolute inset-0 size-full border-0 p-0 font-[inherit] text-[length:inherit] outline-none"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              if (ignoreBlurRef.current) return;
              commitRename();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                ignoreBlurRef.current = true;
                onCancelEdit();
              }
            }}
          />
        </span>
      </span>
    );
  }

  return (
    <ContextMenu onOpenChange={setMenuOpen}>
      <ContextMenuTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className={cn(
            badgeVariants({ variant: selected ? "default" : "secondary" }),
            "text-[11px]",
            selected && "font-bold",
            highlight && "ring-1 ring-primary",
            (menuOpen || dimmed) && "opacity-40",
          )}
          data-match={highlight ? "" : undefined}
        >
          {renderHighlighted(tag, highlight)}
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent
        onCloseAutoFocus={(event) => {
          if (skipCloseFocusRef.current) {
            event.preventDefault();
            skipCloseFocusRef.current = false;
          }
        }}
      >
        <ContextMenuGroup>
          <ContextMenuItem
            onSelect={() => {
              skipCloseFocusRef.current = true;
              onEdit();
            }}
          >
            <Pencil />
            Edit
          </ContextMenuItem>
          <ContextMenuItem variant="destructive" onSelect={onDelete}>
            <Trash />
            Delete
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  );
};
