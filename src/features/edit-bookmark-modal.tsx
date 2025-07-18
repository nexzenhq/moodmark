import { X } from "lucide-react"
import React, { useEffect, useState } from "react"

import { Badge } from "~features/badge"
import type { Bookmark } from "~features/bookmark-storage"
import { Button } from "~features/button"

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
      <div className="plasmo-bg-zinc-50/85 dark:plasmo-bg-zinc-900/65 plasmo-p-6 plasmo-rounded-xl plasmo-shadow-lg plasmo-flex plasmo-flex-col plasmo-items-center plasmo-w-full plasmo-max-w-[450px] plasmo-backdrop-blur-xl plasmo-backdrop-saturate-200">
        <div className="plasmo-mb-4 plasmo-text-2xl plasmo-font-bold plasmo-text-indigo-600 dark:plasmo-text-indigo-400">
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
          <label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            Title
            <input
              className="plasmo-w-full plasmo-mt-1 plasmo-px-2 plasmo-py-1 plasmo-rounded plasmo-border plasmo-bg-zinc-100 dark:plasmo-bg-zinc-700 plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
              value={editForm.title}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, title: e.target.value }))
              }
              required
            />
          </label>
          <label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            Description
            <textarea
              className="plasmo-w-full plasmo-mt-1 plasmo-px-2 plasmo-py-1 plasmo-rounded plasmo-border plasmo-bg-zinc-100 dark:plasmo-bg-zinc-700 plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
              value={editForm.description}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, description: e.target.value }))
              }
              rows={2}
            />
          </label>
          <label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            URL
            <input
              className="plasmo-w-full plasmo-mt-1 plasmo-px-2 plasmo-py-1 plasmo-rounded plasmo-border plasmo-bg-zinc-100 dark:plasmo-bg-zinc-700 plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
              value={editForm.url}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, url: e.target.value }))
              }
              required
              type="url"
            />
          </label>

          <label className="plasmo-text-sm dark:plasmo-text-zinc-400 plasmo-font-semibold">
            Tags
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
            <div className="plasmo-flex plasmo-gap-2 plasmo-mt-1">
              <input
                className="plasmo-flex-1 plasmo-px-2 plasmo-py-1 plasmo-rounded plasmo-border plasmo-bg-zinc-100 dark:plasmo-bg-zinc-700 plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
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
                placeholder="Add tag"
              />
              <Button
                type="button"
                size="sm"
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
                    className="plasmo-cursor-pointer plasmo-bg-zinc-100/65 hover:plasmo-bg-zinc-100 plasmo-border "
                    onClick={() =>
                      setEditForm((f) => ({ ...f, tags: [...f.tags, tag] }))
                    }>
                    + {tag}
                  </Badge>
                ))}
            </div>
          </label>
          <div className="plasmo-flex plasmo-gap-3 plasmo-mt-4 plasmo-w-full plasmo-justify-between">
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                await onDelete(bookmark.id)
              }}>
              Delete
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
