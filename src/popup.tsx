import moodmark_icon_light from "data-base64:/assets/icon_light.png"
import moodmark_icon from "data-base64:/assets/icon.png"
import {
  BookMarked,
  FolderOpen,
  Github,
  Grid2x2Check,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash
} from "lucide-react"
import React, { useEffect, useState } from "react"

import {
  addBookmark,
  addTag,
  getBookmarks,
  getTags,
  removeBookmark,
  updateBookmark
} from "~features/bookmark-storage"
import type { Bookmark } from "~features/bookmark-storage"
import { Button } from "~features/button"
import { Input } from "~features/input"
import { Logo } from "~features/Logo"

import "~style.css"

import { cn } from "~features/utils"

const GITHUB_URL = "https://github.com/ardzero/moodmarkit"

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
    className={`plasmo-border-transparent plasmo-inline-flex plasmo-items-center plasmo-rounded-full plasmo-border plasmo-px-2.5 plasmo-py-0.5 plasmo-text-xs plasmo-font-normal plasmo-transition-colors  ${
      selected
        ? "plasmo-font-semibold plasmo-bg-indigo-600/80 plasmo-text-indigo-100 hover:plasmo-bg-indigo-600/95"
        : " plasmo-bg-zinc-200 hover:plasmo-bg-zinc-300 plasmo-text-zinc-900 plasmo-hover:bg-zinc-200 dark:plasmo-bg-zinc-800 dark:plasmo-text-zinc-50 dark:hover:plasmo-bg-zinc-700"
    }`}
    onClick={onClick}
    type="button">
    {tag}
  </button>
)

// Add useDarkMode hook (copy from options.tsx)
function useDarkMode() {
  const [dark, setDark] = React.useState(() => {
    const stored = localStorage.getItem("plasmo-dark")
    if (stored !== null) return stored === "true"
    return window.matchMedia("(prefers-color-scheme: dark)").matches
  })
  React.useEffect(() => {
    document.documentElement.classList.toggle("plasmo-dark", dark)
    document.body.classList.toggle("plasmo-dark", dark)
    localStorage.setItem("plasmo-dark", String(dark))
  }, [dark])
  return [dark, setDark] as const
}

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
  const [totalBookmarks, setTotalBookmarks] = useState(0)
  // Add dark mode state
  const [dark, setDark] = useDarkMode()

  useEffect(() => {
    getTags().then(setAllTags)
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0]
      setTabId(tab.id)
      getPageMetadata(tab.id).then(setMeta)
      const currentUrl = tab.url
      setUrl(currentUrl)
      getBookmarks().then((bookmarks) => {
        setTotalBookmarks(bookmarks.length)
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
            setTotalBookmarks(bookmarks.length)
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
    setTotalBookmarks((prev) => prev + 1)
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

  const handleDelete = async () => {
    if (!existingBookmark) return
    setLoading(true)
    await removeBookmark(existingBookmark.id)
    setExistingBookmark(null)
    setSelectedTags([])
    setBookmarked(false)
    setTotalBookmarks((prev) => prev - 1)
    setLoading(false)
  }

  return (
    <div
      className={
        (dark ? "plasmo-dark plasmo-bg-zinc-950" : "plasmo-bg-white") +
        " plasmo-p-5 plasmo-w-96 plasmo-max-w-[320px] plasmo-border-zinc-900"
      }>
      <div className="plasmo-flex plasmo-items-center plasmo-justify-between plasmo-gap-4 plasmo-mb-5">
        <div className="plasmo-flex plasmo-items-center">
          {/* <img
            src={dark ? moodmark_icon : moodmark_icon_light}
            className="plasmo-size-6 plasmo-mr-2"
            alt="mdmrk"
          /> */}

          <Logo
            className="plasmo-size-6 plasmo-mr-2"
            fill={
              existingBookmark
                ? dark
                  ? "#0a765a"
                  : "#59b99b"
                : dark
                  ? "#615FFF"
                  : "#7b85ff"
            }
          />
          <span className="plasmo-font-semibold plasmo-text-lg plasmo-text-zinc-900 dark:plasmo-text-zinc-100 plasmo-mr-1">
            Moodmark
          </span>
          <span className="plasmo-font-semibold plasmo-text-zinc-900 dark:plasmo-text-zinc-100 plasmo-text-xs plasmo-font-mono plasmo-mt-1 plasmo-opacity-50 plasmo-tracking-tighter">
            (<span className="plasmo-mr-0.5">{totalBookmarks}</span>stored)
          </span>
        </div>
        {/* theme button */}
        <Button
          onClick={() => setDark((d) => !d)}
          size="icon"
          variant="ghost"
          className="plasmo-text-zinc-700 dark:plasmo-text-zinc-300"
          title={dark ? "Switch to light mode" : "Switch to dark mode"}>
          {dark ? (
            <Sun className="plasmo-size-5" />
          ) : (
            <Moon className="plasmo-size-5" />
          )}
        </Button>
      </div>

      <div className="plasmo-flex plasmo-flex-wrap plasmo-mb-2 plasmo-gap-1">
        {allTags.map((tag, idx) => (
          <TagPill
            key={tag + idx}
            tag={tag}
            selected={selectedTags.includes(tag)}
            onClick={() => handleTagToggle(tag)}
          />
        ))}
      </div>
      <div className="plasmo-flex plasmo-mb-6 plasmo-gap-1">
        <Input
          className="plasmo-flex-1 plasmo-px-4 plasmo-py-2 plasmo-rounded-l plasmo-border plasmo-border-zinc-200 dark:plasmo-border-zinc-700 plasmo-bg-zinc-50 dark:plasmo-bg-zinc-800 plasmo-text-xs plasmo-text-zinc-800 dark:plasmo-text-zinc-100 focus:plasmo-outline-none focus-visible:plasmo-ring-0"
          placeholder="Add custom tag"
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
        />
        <Button size="icon" onClick={handleAddTag} title="add new tag">
          <Plus className="plasmo-w-4 plasmo-h-4" />
        </Button>
      </div>
      <div className="plasmo-mb-6 plasmo-flex plasmo-gap-1">
        {existingBookmark ? (
          <>
            <Button
              className={cn(
                "plasmo-flex-grow",
                bookmarked &&
                  !tagsChanged &&
                  "plasmo-pointer-events-none !plasmo-bg-emerald-600/25 !plasmo-text-emerald-600/60 dark:!plasmo-text-emerald-500/60"
              )}
              onClick={handleUpdate}
              disabled={loading || !tagsChanged}>
              {tagsChanged ? (
                <>
                  <RotateCcw className="plasmo-mr-2 plasmo-size-4" />
                  Update
                </>
              ) : (
                <>
                  <Grid2x2Check className="plasmo-mr-2 plasmo-size-4" />
                  Moodmarked!
                </>
              )}
            </Button>
            <Button
              size="icon"
              title="Delete bookmark"
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}>
              <Trash className="plasmo-size-4" />
            </Button>
          </>
        ) : (
          <Button
            className={cn(
              " plasmo-flex-grow",
              bookmarked
                ? "plasmo-pointer-events-none plasmo-bg-emerald-600/25 plasmo-text-emerald-500"
                : loading &&
                    "plasmo-bg-zinc-200 plasmo-text-zinc-500 dark:plasmo-bg-zinc-800 dark:plasmo-text-zinc-400"
            )}
            onClick={handleBookmark}
            disabled={loading || bookmarked}>
            {bookmarked ? (
              <>
                <Grid2x2Check className="plasmo-mr-2 plasmo-size-4" />
                Moodmarked!
              </>
            ) : loading ? (
              "Saving..."
            ) : (
              <>
                <Sparkles className="plasmo-mr-2 plasmo-size-4" />
                Mookmark it
              </>
            )}
          </Button>
        )}
      </div>

      <div className="plasmo-flex plasmo-flex-col plasmo-gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => chrome.runtime.openOptionsPage()}>
          <FolderOpen className="plasmo-size-4 plasmo-mr-2" /> Open bookmarks
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => window.open(GITHUB_URL, "_blank")}
          type="button">
          <Github className="plasmo-size-4 plasmo-mr-2" /> Open GitHub
        </Button>
      </div>
    </div>
  )
}

export default IndexPopup
