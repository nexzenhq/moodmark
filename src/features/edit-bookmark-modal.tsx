import { Trash2, X } from "lucide-react"
import React, { useEffect, useState } from "react"

import { Badge } from "~features/badge"
import type { Bookmark } from "~features/bookmark-storage"
import { isDefaultTag } from "~features/bookmark-storage"
import { Button } from "~features/button"
import { Input } from "~features/input"
import { Label } from "~features/label"
import { Textarea } from "~features/textarea"
import { cn } from "~features/utils"

interface EditBookmarkModalProps {
  bookmark: Bookmark | null
  onClose: () => void
  onSave: (updated: Bookmark) => Promise<void>
  onDelete: (id: string) => Promise<void>
  allTags: string[]
}

export const EditBookmarkModal: React.FC<EditBookmarkModalProps> = ({
  bookmark,
  onClose,
  onSave,
  onDelete,
  allTags
}) => {
  const [editForm, setEditForm] = useState({
    title: "",
    url: "",
    description: "",
    tags: [] as string[]
  })
  const [editTagInput, setEditTagInput] = useState("")

  useEffect(() => {
    if (bookmark) {
      setEditForm({
        title: bookmark.title,
        url: bookmark.url,
        description: bookmark.description,
        tags: [...bookmark.tags]
      })
      setEditTagInput("")
    }
  }, [bookmark])

  if (!bookmark) return null

  return (
    <div className="plasmo-fixed plasmo-inset-0 plasmo-bg-black/50 plasmo-flex plasmo-items-center plasmo-justify-center plasmo-z-50">
      <div className="plasmo-bg-zinc-50/85 dark:plasmo-bg-zinc-900/65 plasmo-p-8 plasmo-rounded-xl plasmo-shadow-lg plasmo-flex plasmo-flex-col plasmo-w-full plasmo-max-w-[460px] plasmo-backdrop-blur-xl plasmo-backdrop-saturate-200 plasmo-relative">
        <Button
          className="plasmo-absolute plasmo-top-3 plasmo-right-3 plasmo-z-10 dark:plasmo-bg-zinc-600/20"
          onClick={onClose}
          variant="navbtn"
          size="icon"
          aria-label="Close">
          <X className="plasmo-size-5" />
        </Button>
        <div className="plasmo-mb-6 plasmo-text-2xl plasmo-font-bold plasmo-text-indigo-500 dark:plasmo-text-indigo-400 plasmo-text-left">
          Edit Bookmark
        </div>
        <form
          plasmo-backdrop-blur-md
          className="plasmo-flex plasmo-flex-col plasmo-gap-3 plasmo-w-full"
          onSubmit={async (e) => {
            e.preventDefault()
            const updated = {
              ...bookmark,
              ...editForm,
              tags: editForm.tags.filter(Boolean)
            }
            await onSave(updated)
          }}>
          <Label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            <h2 className="plasmo-mb-2">Title</h2>
            <Input
              value={editForm.title}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, title: e.target.value }))
              }
              required
              className="dark:plasmo-text-zinc-100"
              placeholder="Bookmark title"
            />
          </Label>
          <Label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            <h2 className="plasmo-mb-2">Description</h2>
            <Textarea
              value={editForm.description}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, description: e.target.value }))
              }
              rows={2}
              className="dark:plasmo-text-zinc-100"
              placeholder="Description (optional)"
            />
          </Label>
          <Label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            <h2 className="plasmo-mb-2">URL / Link</h2>
            <Input
              value={editForm.url}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, url: e.target.value }))
              }
              required
              type="url"
              className="dark:plasmo-text-zinc-100"
              placeholder="https://example.com"
            />
          </Label>

          <Label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            <h2 className="plasmo-mb-2">Tags</h2>
            <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-1 plasmo-mb-2">
              {editForm.tags.map((tag, i) => (
                <Badge
                  key={tag}
                  variant="transparent"
                  className="plasmo-inline-flex plasmo-place-items-center plasmo-items-center plasmo-gap-1">
                  {tag}
                  <span
                    className="plasmo-cursor-pointer"
                    onClick={() =>
                      setEditForm((f) => ({
                        ...f,
                        tags: f.tags.filter((t, idx) => idx !== i)
                      }))
                    }>
                    <X className="plasmo-size-3" />
                    <span className="plasmo-sr-only">Remove {tag} tag</span>
                  </span>
                </Badge>
              ))}
            </div>
            <div className="plasmo-flex  plasmo-gap-2 plasmo-mt-1 plasmo-place-items-center">
              <Input
                value={editTagInput}
                onChange={(e) => setEditTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    (e.key === "Enter" || e.key === ",") &&
                    editTagInput.trim()
                  ) {
                    e.preventDefault()
                    if (!editForm.tags.includes(editTagInput.trim())) {
                      setEditForm((f) => ({
                        ...f,
                        tags: [...f.tags, editTagInput.trim()]
                      }))
                    }
                    setEditTagInput("")
                  }
                }}
                className="dark:plasmo-text-zinc-100"
                placeholder="Add custom tag"
              />
              <Button
                type="button"
                onClick={() => {
                  if (
                    editTagInput.trim() &&
                    !editForm.tags.includes(editTagInput.trim())
                  ) {
                    setEditForm((f) => ({
                      ...f,
                      tags: [...f.tags, editTagInput.trim()]
                    }))
                    setEditTagInput("")
                  }
                }}>
                Add
              </Button>
            </div>
            {/* Available tags */}
            <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-1 plasmo-mt-2">
              {allTags
                .filter((tag) => !editForm.tags.includes(tag))
                .map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className={cn(
                      "plasmo-cursor-pointer plasmo-border",
                      isDefaultTag(tag)
                        ? "plasmo-bg-blue-100/65 hover:plasmo-bg-blue-200 plasmo-text-blue-700 dark:plasmo-bg-blue-900/30 dark:plasmo-text-blue-300"
                        : "plasmo-bg-zinc-100/65 hover:plasmo-bg-zinc-100"
                    )}
                    onClick={() =>
                      setEditForm((f) => ({ ...f, tags: [...f.tags, tag] }))
                    }>
                    + {tag}
                    {isDefaultTag(tag) && (
                      <span className="plasmo-text-xs plasmo-opacity-60 plasmo-ml-1">
                        •
                      </span>
                    )}
                  </Badge>
                ))}
            </div>
          </Label>
          <div className="plasmo-flex plasmo-gap-3 plasmo-mt-4 plasmo-w-full plasmo-justify-between">
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                await onDelete(bookmark.id)
              }}>
              <Trash2 className="plasmo-size-4 plasmo-mr-2" /> Delete
            </Button>
            <div className="plasmo-flex plasmo-gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="default">
                Save
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
