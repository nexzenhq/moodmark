import {
  Columns2,
  Download,
  Heart,
  LayoutGrid,
  Maximize2,
  MonitorSmartphone,
  Moon,
  Search,
  Sparkles,
  Sun,
  Trash
} from "lucide-react"
import React, { useEffect, useState } from "react"

import {
  addBookmark,
  clearAllData,
  getBookmarks,
  getTags,
  removeBookmark
} from "~features/bookmark-storage"
import type { Bookmark } from "~features/bookmark-storage"
import { Button } from "~features/button"
import { Gradient } from "~features/gradient"
import { LayoutSelector } from "~features/layout-selector"

import "~style.css"

const VIEW_MODES = [
  { key: "grid", icon: <LayoutGrid /> },
  { key: "columns", icon: <Columns2 /> },
  { key: "wide", icon: <Maximize2 /> },
  { key: "mobile", icon: <MonitorSmartphone /> }
]

type ViewMode = "grid" | "columns" | "wide" | "mobile"

function filterBookmarks(bookmarks: Bookmark[], query: string) {
  if (!query.trim()) return bookmarks
  const q = query.toLowerCase()
  return bookmarks.filter(
    (b) =>
      b.url.toLowerCase().includes(q) ||
      b.title.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q) ||
      b.tags.some((t) => t.toLowerCase().includes(q))
  )
}

function exportAsJson(bookmarks: Bookmark[]) {
  const blob = new Blob([JSON.stringify(bookmarks, null, 2)], {
    type: "application/json"
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "moodmark-bookmarks.json"
  a.click()
  URL.revokeObjectURL(url)
}

function showToast(message: string, type: "error" | "success" = "success") {
  const toast = document.createElement("div")
  toast.textContent = message
  toast.className = `plasmo-fixed plasmo-bottom-8 plasmo-left-1/2 -plasmo-translate-x-1/2 plasmo-z-[9999] plasmo-px-4 plasmo-py-2 plasmo-rounded plasmo-shadow-lg plasmo-font-bold plasmo-text-white plasmo-text-center plasmo-text-base ${type === "error" ? "plasmo-bg-red-600" : "plasmo-bg-green-600"}`
  document.body.appendChild(toast)
  setTimeout(() => {
    toast.remove()
  }, 2500)
}

function useDarkMode() {
  const [dark, setDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  )
  useEffect(() => {
    document.documentElement.classList.toggle("plasmo-dark", dark)
    document.body.classList.toggle("plasmo-dark", dark)
  }, [dark])
  return [dark, setDark] as const
}

const OptionsPage = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [query, setQuery] = useState("")
  const [view, setView] = useState<ViewMode>("grid")
  const [dark, setDark] = useDarkMode()
  const [selectedLayout, setSelectedLayout] = useState("grid-2x2")
  const [showConfirm, setShowConfirm] = useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  useEffect(() => {
    getBookmarks().then(setBookmarks)
  }, [])

  const filtered = filterBookmarks(bookmarks, query)

  const handleClear = async () => {
    await clearAllData()
    setBookmarks([])
    setShowConfirm(false)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const imported = JSON.parse(text)
      if (
        !Array.isArray(imported) ||
        !imported.every((b) => b && typeof b === "object" && b.url && b.id)
      ) {
        throw new Error("Invalid format")
      }
      const existing = await getBookmarks()
      const existingIds = new Set(existing.map((b) => b.id))
      const newOnes = imported.filter((b) => !existingIds.has(b.id))
      for (const b of newOnes) {
        await addBookmark(b)
      }
      setBookmarks(await getBookmarks())
      if (newOnes.length > 0) {
        showToast(
          `${newOnes.length} bookmark${newOnes.length === 1 ? "" : "s"} imported!`,
          "success"
        )
      } else {
        showToast("No new bookmarks imported.", "success")
      }
    } catch (err) {
      showToast("Invalid JSON file", "error")
    } finally {
      e.target.value = ""
    }
  }

  return (
    <div>
      <div className="plasmo-bg-white dark:plasmo-bg-zinc-950 plasmo-min-h-screen plasmo-pb-8">
        <Gradient />
        <nav className="plasmo-flex plasmo-flex-wrap plasmo-w-[98vw] plasmo-items-center plasmo-justify-between plasmo-py-2 plasmo-px-2  plasmo-bg-zinc-100/75 dark:plasmo-bg-zinc-700/45 plasmo-backdrop-blur-3xl plasmo-fixed plasmo-top-3 plasmo-left-1/2 -plasmo-translate-x-1/2 plasmo-z-50 plasmo-rounded-lg">
          <div className="plasmo-flex plasmo-items-center plasmo-gap-2">
            <Search className="plasmo-w-5 plasmo-h-5 plasmo-text-zinc-400" />
            <input
              className="plasmo-bg-transparent plasmo-border-none plasmo-outline-none plasmo-text-base plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
              placeholder="Search bookmarks..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="plasmo-ml-4 plasmo-text-xs plasmo-text-zinc-500 dark:plasmo-text-zinc-300 plasmo-font-mono">
              {bookmarks.length} site{bookmarks.length === 1 ? "" : "s"} saved
            </span>
          </div>
          <div className="plasmo-flex plasmo-items-center plasmo-gap-2">
            {VIEW_MODES.map(({ key, icon }) => (
              <button
                key={key}
                className={`plasmo-p-2 plasmo-rounded plasmo-transition-colors ${view === key ? "plasmo-bg-orange-500 plasmo-text-white" : "plasmo-bg-zinc-100 dark:plasmo-bg-zinc-800 plasmo-text-zinc-700 dark:plasmo-text-zinc-200"}`}
                onClick={() => setView(key as ViewMode)}
                type="button">
                {icon}
              </button>
            ))}
            <LayoutSelector
              value={selectedLayout}
              onValueChange={setSelectedLayout}></LayoutSelector>
            <Button
              onClick={() => setDark((d) => !d)}
              size="icon"
              variant="navbtn">
              {dark ? (
                <Sun className="plasmo-size-5" />
              ) : (
                <Moon className="plasmo-size-5" />
              )}
            </Button>
            <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-[8px]">
              <Button>
                <Sparkles className="plasmo-mr-2 plasmo-size-4" />
                Insperation
              </Button>
              <Button variant="navbtn">
                <Heart className="plasmo-mr-2 plasmo-size-4" />
                Donate
              </Button>
            </div>
            <Button
              onClick={() => exportAsJson(filtered)}
              title="Export as JSON"
              variant="navbtn">
              <Download className="plasmo-size-5 plasmo-mr-2" /> Export
            </Button>
            <Button
              onClick={() => fileInputRef.current?.click()}
              title="Import from JSON"
              variant="navbtn">
              <Download className="plasmo-size-5 plasmo-mr-2" /> Import
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={handleImport}
            />
            <Button onClick={() => setShowConfirm(true)} variant="destructive">
              Clear
            </Button>
          </div>
        </nav>

        {showConfirm && (
          <div className="plasmo-fixed plasmo-inset-0 plasmo-bg-black/40 plasmo-flex plasmo-items-center plasmo-justify-center plasmo-z-50">
            <div className="plasmo-bg-white dark:plasmo-bg-zinc-800 plasmo-p-6 plasmo-rounded-xl plasmo-shadow-lg plasmo-flex plasmo-flex-col plasmo-items-center">
              <div className="plasmo-mb-4 plasmo-text-lg plasmo-font-bold plasmo-text-red-600 dark:plasmo-text-red-400">
                Clear all bookmarks and tags?
              </div>
              <div className="plasmo-mb-6 plasmo-text-zinc-700 dark:plasmo-text-zinc-200">
                This cannot be undone.
              </div>
              <div className="plasmo-flex plasmo-gap-4">
                <button
                  className="plasmo-px-4 plasmo-py-2 plasmo-bg-red-500 plasmo-text-white plasmo-rounded plasmo-font-bold plasmo-shadow hover:plasmo-bg-red-600"
                  onClick={handleClear}
                  type="button">
                  Yes, clear
                </button>
                <button
                  className="plasmo-px-4 plasmo-py-2 plasmo-bg-zinc-200 dark:plasmo-bg-zinc-700 plasmo-text-zinc-800 dark:plasmo-text-zinc-100 plasmo-rounded plasmo-font-bold plasmo-shadow hover:plasmo-bg-zinc-300 dark:hover:plasmo-bg-zinc-600"
                  onClick={() => setShowConfirm(false)}
                  type="button">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        <main className="">
          <div className="bookmarks-container plasmo-pt-[4.5rem] plasmo-p-4 plasmo-gap-4">
            {filtered.map((b) => (
              <div key={b.id} className="bookmark plasmo-h-fit">
                <iframe
                  src={b.url}
                  className="plasmo-border-none  bookmark-iframe"
                  title={b.title}
                />

                <div className=" plasmo-flex plasmo-flex-wrap w-full border plasmo-place-items-center plasmo-gap-4 plasmo-justify-between">
                  <div className=" plasmo-max-w-[400px]">
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="plasmo-font-bold plasmo-text-zinc-900 dark:plasmo-text-zinc-100 plasmo-truncate">
                      {b.title || b.url}
                    </a>
                    <div className="plasmo-text-xs plasmo-text-zinc-600 dark:plasmo-text-zinc-300 plasmo-truncate">
                      {b.description}
                    </div>
                    <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-1">
                      {b.tags.map((tag) => (
                        <span
                          key={tag}
                          className="plasmo-bg-orange-100 dark:plasmo-bg-orange-900 plasmo-text-orange-700 dark:plasmo-text-orange-300 plasmo-px-2 plasmo-py-0.5 plasmo-rounded-full plasmo-text-xs">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Button
                    onClick={async () => {
                      await removeBookmark(b.id)
                      setBookmarks((prev) =>
                        prev.filter((bm) => bm.id !== b.id)
                      )
                    }}
                    title="Delete bookmark"
                    variant="destructive"
                    size="icon">
                    <Trash className="plasmo-size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}

export default OptionsPage
