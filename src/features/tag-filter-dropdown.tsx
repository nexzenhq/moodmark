import {
  Check,
  Heart,
  PencilLine,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  X
} from "lucide-react"
import React, { useEffect, useRef, useState } from "react"

import { Badge } from "~features/badge"
import {
  addTag,
  getTags,
  isDefaultTag,
  removeTag,
  resetTagsToDefault
} from "~features/bookmark-storage"
import { Button } from "~features/button"
import { Input } from "~features/input"
import { cn } from "~features/utils"

interface TagFilterDropdownProps {
  selected: string[]
  onChange: (tags: string[]) => void
  onTagsChanged?: () => void
}

export const TagFilterDropdown: React.FC<TagFilterDropdownProps> = ({
  selected,
  onChange,
  onTagsChanged
}) => {
  const [open, setOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [search, setSearch] = useState("")
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [showFavourites, setShowFavourites] = useState(
    selected.includes("__FAVOURITES__")
  )
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) getTags().then(setTags)
  }, [open])

  useEffect(() => {
    setShowFavourites(selected.includes("__FAVOURITES__"))
  }, [selected])

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener("mousedown", handler)
    return () => window.removeEventListener("mousedown", handler)
  }, [open])

  const filteredTags = tags.filter((t) =>
    t.toLowerCase().includes(search.toLowerCase())
  )

  const toggleTag = (tag: string) => {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag))
    } else {
      onChange([...selected, tag])
    }
  }

  // Inline tag add/remove logic
  const handleAdd = async () => {
    const tag = input.trim()
    if (!tag || tags.includes(tag)) return
    setLoading(true)
    await addTag(tag)
    const newTags = await getTags()
    setTags(newTags)
    setInput("")
    setLoading(false)
    onTagsChanged?.()
  }

  const handleRemove = async (tag: string) => {
    setLoading(true)
    await removeTag(tag)
    const newTags = await getTags()
    setTags(newTags)
    setLoading(false)
    // If a removed tag was selected, unselect it
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag))
    }
    // Trigger refresh of bookmarks to sync with tag removal
    onTagsChanged?.()
  }

  const handleResetToDefault = async () => {
    setLoading(true)
    await resetTagsToDefault()
    const newTags = await getTags()
    setTags(newTags)
    setLoading(false)
    // Clear selected tags since they might not exist anymore
    onChange([])
    onTagsChanged?.()
  }

  return (
    <div className="plasmo-relative" ref={ref}>
      <Button
        variant="navbtn"
        size="icon"
        className={cn(
          selected.length > 0
            ? "!plasmo-bg-indigo-500/25 !plasmo-text-indigo-500 dark:!plasmo-bg-indigo-400/20 dark:!plasmo-text-indigo-400"
            : open &&
                "!plasmo-bg-zinc-500/30 dark:!plasmo-bg-zinc-500/25 dark:!plasmo-text-zinc-50"
        )}
        onClick={() => {
          setOpen((v) => !v)
          setEditMode(false)
        }}
        title="Filter by tags"
        type="button">
        <Tag className="plasmo-size-5 " />
      </Button>
      {open && (
        <div className="plasmo-absolute plasmo-top-11 -plasmo-right-2 plasmo-z-50 plasmo-w-[340px] plasmo-bg-zinc-50 dark:plasmo-bg-zinc-900/95 plasmo-rounded-xl plasmo-shadow-2xl plasmo-p-4 plasmo-flex plasmo-flex-col plasmo-gap-3 plasmo-border plasmo-border-zinc-200 dark:plasmo-border-zinc-800 ">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (showFavourites) {
                setShowFavourites(false)
                onChange(selected.filter((t) => t !== "__FAVOURITES__"))
              } else {
                setShowFavourites(true)
                onChange([
                  "__FAVOURITES__",
                  ...selected.filter((t) => t !== "__FAVOURITES__")
                ])
              }
            }}
            className={
              showFavourites
                ? "!plasmo-bg-indigo-500/25 !plasmo-text-indigo-500 dark:!plasmo-bg-indigo-400/20 dark:!plasmo-text-indigo-400"
                : ""
            }
            type="button">
            <Heart
              className={cn(
                "plasmo-h-4 plasmo-w-4 plasmo-mr-2",
                showFavourites &&
                  "plasmo-text-indigo-500 plasmo-fill-indigo-500 dark:plasmo-fill-indigo-400 dark:plasmo-text-indigo-400"
              )}
              strokeWidth={3}
            />
            Favourites
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditMode((v) => !v)}
            className={cn(
              editMode &&
                "!plasmo-bg-indigo-500/25 !plasmo-text-indigo-500 dark:!plasmo-bg-indigo-400/20 dark:!plasmo-text-indigo-400"
            )}
            type="button">
            <PencilLine
              className={cn(
                "plasmo-size-4 plasmo-mr-2",
                editMode &&
                  "plasmo-text-indigo-500 plasmo-fill-indigo-500 dark:plasmo-fill-indigo-400 dark:plasmo-text-indigo-400"
              )}
            />{" "}
            Edit Tags
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetToDefault}
            disabled={loading}
            className="plasmo-text-orange-600 dark:plasmo-text-orange-400 hover:plasmo-bg-orange-50 dark:hover:plasmo-bg-orange-900/20"
            type="button">
            <RotateCcw className="plasmo-size-4 plasmo-mr-2" />
            Reset to Default
          </Button>
          {!editMode ? (
            <>
              <div className="plasmo-flex plasmo-items-center plasmo-gap-2 plasmo-bg-zinc-100 dark:plasmo-bg-zinc-800 plasmo-rounded-lg plasmo-px-2 plasmo-py-1">
                <Search className="plasmo-h-4 plasmo-w-4 plasmo-text-zinc-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tags..."
                  className="plasmo-bg-transparent plasmo-border-0 focus:plasmo-ring-0 focus:plasmo-border-0 plasmo-shadow-none plasmo-text-sm plasmo-p-0 plasmo-h-8 plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
                />
              </div>
              <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-2 plasmo-max-h-32 plasmo-overflow-y-auto plasmo-mb-1">
                {filteredTags.length === 0 && (
                  <span className="plasmo-text-zinc-400 plasmo-text-sm">
                    No tags found.
                  </span>
                )}
                {filteredTags.map((tag) => (
                  <Badge
                    key={tag}
                    className={cn(
                      "plasmo-px-3 plasmo-py-1 plasmo-cursor-pointer plasmo-transition-all plasmo-flex plasmo-items-center plasmo-gap-1",
                      selected.includes(tag)
                        ? "plasmo-bg-indigo-500/90 plasmo-text-white dark:plasmo-bg-indigo-400 plasmo-shadow-md"
                        : isDefaultTag(tag)
                          ? "plasmo-bg-blue-100/80 plasmo-text-blue-700 dark:plasmo-bg-blue-900/30 dark:plasmo-text-blue-300 hover:plasmo-bg-blue-200 dark:hover:plasmo-bg-blue-900/50"
                          : "plasmo-bg-zinc-200/80 plasmo-text-zinc-700 dark:plasmo-bg-zinc-700/60 dark:plasmo-text-zinc-100 hover:plasmo-bg-indigo-100 dark:hover:plasmo-bg-indigo-900/30"
                    )}
                    variant="transparent"
                    onClick={() => toggleTag(tag)}>
                    {tag}
                    {isDefaultTag(tag) && (
                      <span className="plasmo-text-xs plasmo-opacity-60 plasmo-ml-1">
                        •
                      </span>
                    )}
                    {selected.includes(tag) && (
                      <Check className="plasmo-size-3 plasmo-ml-1" />
                    )}
                  </Badge>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="plasmo-flex plasmo-items-center plasmo-gap-1 plasmo-bg-zinc-100 dark:plasmo-bg-zinc-800 plasmo-rounded-lg plasmo-px-1 plasmo-py-1">
                <Plus className="plasmo-size-5 plasmo-text-zinc-400 plasmo-mx-1" />
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAdd()
                  }}
                  placeholder="Add new tag"
                  disabled={loading}
                  className="plasmo-bg-transparent plasmo-border-0 focus:plasmo-ring-0 focus:plasmo-border-0 plasmo-shadow-none plasmo-text-sm plasmo-p-0 plasmo-h-8 plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
                />
                <Button
                  type="button"
                  onClick={handleAdd}
                  disabled={
                    loading || !input.trim() || tags.includes(input.trim())
                  }
                  className="plasmo-text-xs"
                  size="sm">
                  Add
                </Button>
              </div>
              <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-2 plasmo-max-h-32 plasmo-overflow-y-auto plasmo-mt-2">
                {tags.length === 0 && (
                  <span className="plasmo-text-zinc-400">No tags yet.</span>
                )}
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className={cn(
                      "plasmo-flex plasmo-items-center plasmo-gap-1 plasmo-px-2.5 plasmo-py-1",
                      isDefaultTag(tag) &&
                        "plasmo-bg-blue-100/80 plasmo-text-blue-700 dark:plasmo-bg-blue-900/30 dark:plasmo-text-blue-300"
                    )}>
                    {tag}
                    {isDefaultTag(tag) && (
                      <span className="plasmo-text-xs plasmo-opacity-60 plasmo-mr-1">
                        •
                      </span>
                    )}
                    <button
                      type="button"
                      className="plasmo-ml-1 plasmo-text-zinc-400 hover:plasmo-text-rose-500 plasmo-transition-colors"
                      onClick={() => handleRemove(tag)}
                      disabled={loading}
                      tabIndex={-1}
                      aria-label={`Remove tag ${tag}`}>
                      <Trash2 className="plasmo-size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
