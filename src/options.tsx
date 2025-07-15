import {
  Columns2,
  Download,
  LayoutGrid,
  Maximize2,
  MonitorSmartphone,
  Moon,
  Search,
  Sun
} from "lucide-react"
import React, { useEffect, useState } from "react"

import { getBookmarks, getTags } from "~features/bookmark-storage"
import type { Bookmark } from "~features/bookmark-storage"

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

function exportAsMarkdown(bookmarks: Bookmark[]) {
  const md = bookmarks
    .map(
      (b) =>
        `- [${b.title || b.url}](${b.url})\n  - ${b.description}\n  - Tags: ${b.tags.join(", ")}`
    )
    .join("\n\n")
  const blob = new Blob([md], { type: "text/markdown" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "moodmark-bookmarks.md"
  a.click()
  URL.revokeObjectURL(url)
}

function useDarkMode() {
  const [dark, setDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  )
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  return [dark, setDark] as const
}

const OptionsPage = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [query, setQuery] = useState("")
  const [view, setView] = useState<ViewMode>("grid")
  const [dark, setDark] = useDarkMode()

  useEffect(() => {
    getBookmarks().then(setBookmarks)
  }, [])

  const filtered = filterBookmarks(bookmarks, query)

  return (
    <div className="plasmo-bg-white dark:plasmo-bg-slate-900 plasmo-min-h-screen plasmo-pb-8">
      <nav className="plasmo-flex plasmo-items-center plasmo-justify-between plasmo-p-4 plasmo-border-b plasmo-border-slate-200 dark:plasmo-border-slate-800">
        <div className="plasmo-flex plasmo-items-center plasmo-gap-2">
          <Search className="plasmo-w-5 plasmo-h-5 plasmo-text-slate-400" />
          <input
            className="plasmo-bg-transparent plasmo-border-none plasmo-outline-none plasmo-text-base plasmo-text-slate-900 dark:plasmo-text-slate-100"
            placeholder="Search bookmarks..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="plasmo-flex plasmo-items-center plasmo-gap-2">
          {VIEW_MODES.map(({ key, icon }) => (
            <button
              key={key}
              className={`plasmo-p-2 plasmo-rounded plasmo-transition-colors ${view === key ? "plasmo-bg-orange-500 plasmo-text-white" : "plasmo-bg-slate-100 dark:plasmo-bg-slate-800 plasmo-text-slate-700 dark:plasmo-text-slate-200"}`}
              onClick={() => setView(key as ViewMode)}
              type="button">
              {icon}
            </button>
          ))}
          <button
            className="plasmo-p-2 plasmo-rounded plasmo-bg-slate-100 dark:plasmo-bg-slate-800 plasmo-text-slate-700 dark:plasmo-text-slate-200 plasmo-transition-colors"
            onClick={() => setDark((d) => !d)}
            type="button">
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="plasmo-p-2 plasmo-rounded plasmo-bg-slate-100 dark:plasmo-bg-slate-800 plasmo-text-slate-700 dark:plasmo-text-slate-200 plasmo-transition-colors"
            onClick={() => exportAsJson(filtered)}
            type="button"
            title="Export as JSON">
            <Download className="plasmo-w-4 plasmo-h-4" />
          </button>
          <button
            className="plasmo-p-2 plasmo-rounded plasmo-bg-slate-100 dark:plasmo-bg-slate-800 plasmo-text-slate-700 dark:plasmo-text-slate-200 plasmo-transition-colors"
            onClick={() => exportAsMarkdown(filtered)}
            type="button"
            title="Export as Markdown">
            <Download className="plasmo-w-4 plasmo-h-4" />
            <span className="plasmo-sr-only">Export as Markdown</span>
          </button>
        </div>
      </nav>
      <main className="plasmo-p-4 plasmo-grid plasmo-gap-6 plasmo-grid-cols-1 sm:plasmo-grid-cols-2 md:plasmo-grid-cols-3">
        {filtered.map((b) => (
          <div
            key={b.id}
            className="plasmo-bg-slate-50 dark:plasmo-bg-slate-800 plasmo-rounded-lg plasmo-shadow plasmo-p-3 plasmo-flex plasmo-flex-col plasmo-gap-2">
            <div className="plasmo-w-full plasmo-h-40 plasmo-bg-slate-200 dark:plasmo-bg-slate-700 plasmo-rounded plasmo-overflow-hidden plasmo-mb-2">
              {b.ogImage ? (
                <img
                  src={b.ogImage}
                  alt="preview"
                  className="plasmo-w-full plasmo-h-full plasmo-object-cover"
                />
              ) : (
                <iframe
                  src={b.url}
                  className="plasmo-w-full plasmo-h-full plasmo-border-none"
                  title={b.title}
                />
              )}
            </div>
            <a
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              className="plasmo-font-bold plasmo-text-slate-900 dark:plasmo-text-slate-100 plasmo-truncate">
              {b.title || b.url}
            </a>
            <div className="plasmo-text-xs plasmo-text-slate-600 dark:plasmo-text-slate-300 plasmo-truncate">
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
        ))}
      </main>
    </div>
  )
}

export default OptionsPage
