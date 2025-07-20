import { BookMarked, FolderOpen, Github, Plus } from "lucide-react"
import React, { useEffect, useState } from "react"

import {
  addBookmark,
  addTag,
  getBookmarks,
  getTags,
  isDefaultTag,
  updateBookmark
} from "~features/bookmark-storage"
import type { Bookmark } from "~features/bookmark-storage"

import "~style.css"

const GITHUB_URL = "https://github.com/ardastroid/moodmark"

// function getCurrentTabUrl(): Promise<string> {
//   return new Promise((resolve) => {
//     chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
//       resolve(tabs[0]?.url || "")
//     })
//   })
// }

function getPageMetadata(
  tabId: number
): Promise<{ title: string; description: string; ogImage: string }> {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(
      tabId,
      { type: "moodmark_extract_metadata" },
      (resp) => resolve(resp || { title: "", description: "", ogImage: "" })
    )
  })
}

const TagPill = ({
  tag,
  selected,
  onClick
}: {
  tag: string
  selected: boolean
  onClick: () => void
}) => (
  <button
    className={`plasmo-px-3 plasmo-py-1 plasmo-rounded-lg plasmo-text-xs plasmo-mr-2 plasmo-mb-2 plasmo-border plasmo-transition-colors plasmo-flex plasmo-items-center plasmo-gap-1 ${
      selected
        ? "plasmo-bg-orange-500 plasmo-text-white plasmo-border-orange-500"
        : isDefaultTag(tag)
          ? "plasmo-bg-blue-100 dark:plasmo-bg-blue-900/30 plasmo-text-blue-700 dark:plasmo-text-blue-300 plasmo-border-blue-200 dark:plasmo-border-blue-700"
          : "plasmo-bg-zinc-100 dark:plasmo-bg-zinc-800 plasmo-text-zinc-700 dark:plasmo-text-zinc-200 plasmo-border-zinc-200 dark:plasmo-border-zinc-700"
    }`}
    onClick={onClick}
    type="button">
    {tag}
    {isDefaultTag(tag) && (
      <span className="plasmo-text-xs plasmo-opacity-60">•</span>
    )}
  </button>
)

function IndexPopup() {
  const [allTags, setAllTags] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [customTag, setCustomTag] = useState("")
  const [loading, setLoading] = useState(false)
  const [meta, setMeta] = useState<{
    title: string
    description: string
    ogImage: string
  }>({ title: "", description: "", ogImage: "" })
  const [tabId, setTabId] = useState<number | null>(null)
  const [bookmarked, setBookmarked] = useState(false)
  const [existingBookmark, setExistingBookmark] = useState<Bookmark | null>(
    null
  )
  const [url, setUrl] = useState("")
  const [tagsChanged, setTagsChanged] = useState(false)

  useEffect(() => {
    getTags().then(setAllTags)
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0]
      setTabId(tab.id)
      getPageMetadata(tab.id).then(setMeta)
      const currentUrl = tab.url
      setUrl(currentUrl)
      getBookmarks().then((bookmarks) => {
        const found = bookmarks.find((b) => b.url === currentUrl)
        if (found) {
          setExistingBookmark(found)
          setSelectedTags(found.tags)
          setBookmarked(true)
        }
      })
    })
  }, [])

  // Refresh tags when popup gains focus (e.g., when switching back from options page)
  useEffect(() => {
    const handleFocus = () => {
      refreshTags()
    }
    window.addEventListener("focus", handleFocus)
    return () => window.removeEventListener("focus", handleFocus)
  }, [])

  // Listen for storage changes to keep in sync
  useEffect(() => {
    const handleStorageChange = (changes: {
      [key: string]: chrome.storage.StorageChange
    }) => {
      if (changes.moodmark_tags || changes.moodmark_bookmarks) {
        refreshTags()
        // Also refresh bookmark data if needed
        if (changes.moodmark_bookmarks && url) {
          getBookmarks().then((bookmarks) => {
            const found = bookmarks.find((b) => b.url === url)
            if (found) {
              setExistingBookmark(found)
              setSelectedTags(found.tags)
              setBookmarked(true)
            } else {
              setExistingBookmark(null)
              setSelectedTags([])
              setBookmarked(false)
            }
          })
        }
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [url])

  useEffect(() => {
    if (existingBookmark) {
      setTagsChanged(
        selectedTags.sort().join(",") !== existingBookmark.tags.sort().join(",")
      )
    }
  }, [selectedTags, existingBookmark])

  const handleTagToggle = (tag: string) => {
    setSelectedTags((tags) =>
      tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]
    )
  }

  const handleAddTag = async () => {
    if (!customTag.trim()) return
    await addTag(customTag.trim())
    setAllTags(await getTags())
    setSelectedTags((tags) => [...tags, customTag.trim()])
    setCustomTag("")
  }

  // Refresh tags when they might have changed (e.g., from options page)
  const refreshTags = async () => {
    setAllTags(await getTags())
  }

  const handleBookmark = async () => {
    setLoading(true)
    const bookmark: Bookmark = {
      id: url,
      url,
      title: meta.title,
      description: meta.description,
      tags: selectedTags,
      ogImage: meta.ogImage,
      createdAt: Date.now(),
      favourite: false
    }
    await addBookmark(bookmark)
    setBookmarked(true)
    setExistingBookmark(bookmark)
    setLoading(false)
  }

  const handleUpdate = async () => {
    if (!existingBookmark) return
    setLoading(true)
    await updateBookmark(existingBookmark.id, { tags: selectedTags })
    setExistingBookmark({ ...existingBookmark, tags: selectedTags })
    setTagsChanged(false)
    setLoading(false)
  }

  return (
    <div
      className="plasmo-dark plasmo-p-6  plasmo-bg-zinc-900 plasmo-w-96
     plasmo-max-w-[320px] plasmo-border-zinc-800">
      <div className="plasmo-flex plasmo-items-center plasmo-mb-4">
        <BookMarked className="plasmo-w-5 plasmo-h-5 plasmo-mr-2 plasmo-text-orange-500" />
        <span className="plasmo-font-bold plasmo-text-lg plasmo-text-zinc-900 dark:plasmo-text-zinc-100">
          Moodmark
        </span>
      </div>
      <div className="plasmo-flex plasmo-flex-wrap plasmo-mb-2">
        {allTags.map((tag, idx) => (
          <TagPill
            key={tag + idx}
            tag={tag}
            selected={selectedTags.includes(tag)}
            onClick={() => handleTagToggle(tag)}
          />
        ))}
      </div>
      <div className="plasmo-flex plasmo-mb-2">
        <input
          className="plasmo-flex-1 plasmo-px-4 plasmo-py-2 plasmo-rounded-l plasmo-border plasmo-border-zinc-200 dark:plasmo-border-zinc-700 plasmo-bg-zinc-50 dark:plasmo-bg-zinc-800 plasmo-text-xs plasmo-text-zinc-800 dark:plasmo-text-zinc-100 focus:plasmo-outline-none"
          placeholder="Add custom tag"
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
        />
        <button
          className="plasmo-px-3 plasmo-bg-orange-500 plasmo-text-white plasmo-rounded-r plasmo-text-xs plasmo-font-bold plasmo-border-none plasmo-transition-colors hover:plasmo-bg-orange-600"
          onClick={handleAddTag}
          type="button">
          <Plus className="plasmo-w-4 plasmo-h-4" />
        </button>
      </div>
      <div className="plasmo-mb-6">
        {existingBookmark ? (
          <button
            className="plasmo-w-full plasmo-py-2 plasmo-bg-gradient-to-b plasmo-from-orange-500 plasmo-to-orange-400 plasmo-text-white plasmo-font-bold plasmo-rounded-lg plasmo-shadow-md plasmo-transition-all hover:plasmo-from-orange-600 hover:plasmo-to-orange-500 disabled:plasmo-opacity-60"
            onClick={handleUpdate}
            disabled={loading || !tagsChanged}
            type="button">
            {tagsChanged ? "Update" : "Bookmarked!"}
          </button>
        ) : (
          <button
            className="plasmo-w-full plasmo-py-2 plasmo-bg-gradient-to-b plasmo-from-orange-500 plasmo-to-orange-400 plasmo-text-white plasmo-font-bold plasmo-rounded-lg plasmo-shadow-md plasmo-transition-all hover:plasmo-from-orange-600 hover:plasmo-to-orange-500 disabled:plasmo-opacity-60"
            onClick={handleBookmark}
            disabled={loading || bookmarked}
            type="button">
            {bookmarked
              ? "Bookmarked!"
              : loading
                ? "Saving..."
                : "Bookmarkify it"}
          </button>
        )}
      </div>

      <div className="plasmo-flex plasmo-flex-col plasmo-gap-2">
        <button
          className="plasmo-w-full plasmo-py-2 plasmo-bg-zinc-100 dark:plasmo-bg-zinc-800 plasmo-text-zinc-800 dark:plasmo-text-zinc-100 plasmo-rounded-lg plasmo-flex plasmo-items-center plasmo-justify-center plasmo-gap-2 plasmo-font-medium plasmo-border-none plasmo-transition-colors hover:plasmo-bg-zinc-200 dark:hover:plasmo-bg-zinc-700"
          onClick={() => chrome.runtime.openOptionsPage()}
          type="button">
          <FolderOpen className="plasmo-w-4 plasmo-h-4" /> Open bookmarks
        </button>
        <button
          className="plasmo-w-full plasmo-py-2 plasmo-bg-zinc-50 dark:plasmo-bg-zinc-900 plasmo-text-zinc-700 dark:plasmo-text-zinc-200 plasmo-rounded-lg plasmo-flex plasmo-items-center plasmo-justify-center plasmo-gap-2 plasmo-font-medium plasmo-border-none plasmo-transition-colors hover:plasmo-bg-zinc-100 dark:hover:plasmo-bg-zinc-800"
          onClick={() => window.open(GITHUB_URL, "_blank")}
          type="button">
          <Github className="plasmo-w-4 plasmo-h-4" /> Open GitHub
        </button>
      </div>
    </div>
  )
}

export default IndexPopup
