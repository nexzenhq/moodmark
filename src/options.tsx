import { ReactLenis, useLenis } from "lenis/dist/lenis-react"
import {
  Download,
  Heart,
  Moon,
  MousePointer2,
  PencilLine,
  Search,
  Sparkles,
  SquareArrowOutUpRight,
  Sun,
  Tag,
  Trash2
} from "lucide-react"
import React, { useEffect, useState } from "react"

import "lenis/dist/lenis.css"

import { Badge } from "~features/badge"
import {
  addBookmark,
  clearAllData,
  getBookmarks,
  getTags,
  removeBookmark,
  storage,
  updateBookmark
} from "~features/bookmark-storage"
import type { Bookmark } from "~features/bookmark-storage"
import { Button } from "~features/button"
import { Checkbox } from "~features/checkbox"
import { DialogBase } from "~features/dialog-base"
import { EditBookmarkModal } from "~features/edit-bookmark-modal"
import { Gradient } from "~features/gradient"
import { LayoutSelector } from "~features/layout-selector"
import { SearchBar } from "~features/search-bar"
import { TagFilterDropdown } from "~features/tag-filter-dropdown"
import { ToTopButton } from "~features/to-top-button"
import { cn } from "~features/utils"

import "~style.css"

import { NoBookmark } from "~features/no-bookmar"

// Custom hook to use Lenis for scroll-related functionality
function useLenisScroll() {
  const lenis = useLenis()

  const scrollToTop = () => {
    if (lenis) {
      lenis.scrollTo(0, {
        duration: 1.5,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
      })
    }
  }

  const scrollToElement = (element: HTMLElement, offset = 0) => {
    if (lenis) {
      const rect = element.getBoundingClientRect()
      const scrollTop = lenis.scroll + rect.top + offset
      lenis.scrollTo(scrollTop, { duration: 1.2 })
    }
  }

  const scrollToPosition = (position: number, duration = 1.2) => {
    if (lenis) {
      lenis.scrollTo(position, { duration })
    }
  }

  // Example of using Lenis scroll events
  useEffect(() => {
    if (lenis) {
      const onScroll = (e: any) => {
        // You can access scroll data like:
        // e.scroll - current scroll position
        // e.velocity - scroll velocity
        // e.direction - scroll direction (1 for down, -1 for up)
        // console.log('Scrolling:', e.scroll, e.velocity, e.direction)
      }

      lenis.on("scroll", onScroll)
      return () => lenis.off("scroll", onScroll)
    }
  }, [lenis])

  return { lenis, scrollToTop, scrollToElement, scrollToPosition }
}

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
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const date = String(now.getDate()).padStart(2, "0")
  const count = bookmarks.length

  const filename = `moodmark_${year}_${month}_${date}_bookmarks_count_${count}.json`

  const blob = new Blob([JSON.stringify(bookmarks, null, 2)], {
    type: "application/json"
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function showToast(message: string, type: "error" | "success" = "success") {
  const toast = document.createElement("div")
  toast.textContent = message
  toast.className = `plasmo-toast-anim plasmo-fixed plasmo-bottom-8 plasmo-right-6 plasmo-z-[9999] plasmo-px-4 plasmo-py-2 plasmo-rounded plasmo-shadow-lg plasmo-font-bold plasmo-text-white plasmo-text-center plasmo-text-base ${type === "error" ? "plasmo-bg-rose-600" : "plasmo-bg-green-600"}`
  document.body.appendChild(toast)
  // Animate in
  setTimeout(() => toast.classList.add("plasmo-toast-in"), 10)
  // Animate out before removal
  setTimeout(() => {
    toast.classList.remove("plasmo-toast-in")
    toast.classList.add("plasmo-toast-out")
    setTimeout(() => toast.remove(), 300)
  }, 2500)
}

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem("plasmo-dark")
    if (stored !== null) return stored === "true"
    return window.matchMedia("(prefers-color-scheme: dark)").matches
  })
  useEffect(() => {
    document.documentElement.classList.toggle("plasmo-dark", dark)
    document.body.classList.toggle("plasmo-dark", dark)
    localStorage.setItem("plasmo-dark", String(dark))
  }, [dark])
  // Listen for localStorage changes (from other tabs/popups)
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === "plasmo-dark") {
        setDark(e.newValue === "true")
      }
    }
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [])
  return [dark, setDark] as const
}

const OptionsPage = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [query, setQuery] = useState("")
  const [dark, setDark] = useDarkMode()
  const [selectEnabled, setSelectEnabled] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [selectedLayout, setSelectedLayout] = useState("2grid")
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null)
  const [allTags, setAllTags] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isExporting, setIsExporting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Use Lenis scroll functionality
  const { scrollToTop } = useLenisScroll()

  useEffect(() => {
    Promise.all([getBookmarks(), getTags()]).then(
      ([bookmarksData, tagsData]) => {
        setBookmarks(bookmarksData)
        setAllTags(tagsData)
        setIsLoading(false)
      }
    )
  }, [])

  useEffect(() => {
    getTags().then(setAllTags)
  }, [bookmarks])

  // Refresh bookmarks when tags change to keep in sync
  const handleTagsChanged = async () => {
    setAllTags(await getTags())
    setBookmarks(await getBookmarks())
  }

  // Listen for storage changes to keep in sync
  useEffect(() => {
    const handleStorageChange = (changes: {
      [key: string]: chrome.storage.StorageChange
    }) => {
      if (changes.moodmark_tags || changes.moodmark_bookmarks) {
        handleTagsChanged()
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [])

  const filtered = filterBookmarks(bookmarks, query).filter((b) => {
    const favActive = selectedTags.includes("__FAVOURITES__")
    const tags = selectedTags.filter((t) => t !== "__FAVOURITES__")
    if (favActive && tags.length > 0) {
      return b.favourite && tags.every((tag) => b.tags.includes(tag))
    } else if (favActive) {
      return b.favourite
    } else if (tags.length > 0) {
      return tags.every((tag) => b.tags.includes(tag))
    } else {
      return true
    }
  })

  const allFilteredIds = filtered.map((b) => b.id)
  const allSelected =
    selectedIds.length === allFilteredIds.length && allFilteredIds.length > 0
  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : allFilteredIds)
  }
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }
  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      showToast("Select bookmarks first!", "error")
      return
    }
    setShowDeleteConfirm(true)
  }
  const confirmDelete = async () => {
    for (const id of selectedIds) await removeBookmark(id)
    setBookmarks((prev) => prev.filter((b) => !selectedIds.includes(b.id)))
    setSelectedIds([])
    setShowDeleteConfirm(false)
    showToast(`Deleted selected bookmarks`, "success")
  }
  const handleExportSelected = async () => {
    if (selectedIds.length === 0) {
      showToast("Select bookmarks first!", "error")
      return
    }
    setIsExporting(true)
    try {
      exportAsJson(filtered.filter((b) => selectedIds.includes(b.id)))
    } finally {
      // Small delay to show the spinner briefly
      setTimeout(() => setIsExporting(false), 500)
    }
  }

  // const handleClear = async () => {
  //   await clearAllData()
  //   setBookmarks([])
  //   setShowConfirm(false)
  // }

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

      // Sanitize imported data
      const sanitized = imported
        .map((b) => ({
          id: String(b.id || "").trim(),
          url: String(b.url || "").trim(),
          title: String(b.title || "").trim(),
          description: String(b.description || "").trim(),
          tags: Array.isArray(b.tags)
            ? b.tags
                .map((t) => String(t || "").trim())
                .filter((t) => t.length > 0)
            : [],
          ogImage: String(b.ogImage || "").trim(),
          favourite: Boolean(b.favourite),
          createdAt: b.createdAt ? new Date(b.createdAt).getTime() : Date.now()
        }))
        .filter((b) => b.id && b.url && b.url.length > 0)

      if (sanitized.length === 0) {
        throw new Error("No valid bookmarks found")
      }

      const existing = await getBookmarks()
      const existingIds = new Set(existing.map((b) => b.id))
      const newOnes = sanitized.filter((b) => !existingIds.has(b.id))

      for (const b of newOnes) {
        await addBookmark(b)
      }

      // Sync all tags from all bookmarks after import
      const allImportedTags = Array.from(
        new Set(sanitized.flatMap((b) => b.tags || []))
      )
      const tags = await getTags()
      let changed = false
      for (const tag of allImportedTags) {
        if (!tags.includes(tag)) {
          tags.push(tag)
          changed = true
        }
      }
      if (changed) await storage.set("moodmark_tags", tags)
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
        <nav className="plasmo-flex plasmo-flex-wrap plasmo-w-[98vw] plasmo-items-center plasmo-justify-between plasmo-gap-6 plasmo-py-2 plasmo-px-2  plasmo-bg-zinc-100/85 dark:plasmo-bg-zinc-700/75 plasmo-backdrop-blur-3xl plasmo-fixed plasmo-top-3 plasmo-left-1/2 -plasmo-translate-x-1/2 plasmo-z-50 plasmo-rounded-lg plasmo-shadow-[rgba(0,0,0,0.12)_0px_12px_20px_0px] dark:plasmo-shadow-[0px_0px_35px_10px_rgba(9,9,11,0.17)]">
          {/* left action btns */}
          <div className="plasmo-flex plasmo-gap-2" id="left-btns">
            <Button
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setDark((d) => !d)}
              size="icon"
              className="plasmo-size-9"
              variant="navbtn">
              {dark ? (
                <Sun className="plasmo-size-5" />
              ) : (
                <Moon className="plasmo-size-5" />
              )}
            </Button>
            <LayoutSelector
              value={selectedLayout}
              onValueChange={setSelectedLayout}
            />
            <Button
              size="sm"
              onClick={() => setSelectEnabled((v) => !v)}
              className={cn(
                selectEnabled &&
                  "!plasmo-bg-indigo-500/25 hover:plasmo-bg-zinc-50/80 dark:!plasmo-bg-indigo-400/20 dark:!plasmo-text-zinc-50"
              )}
              title="Select bookmarks to delete or export"
              variant="navbtn">
              <MousePointer2
                className={cn(
                  "plasmo-size-5 min-[1250px]:plasmo-mr-2",
                  selectEnabled &&
                    "plasmo-text-indigo-500 plasmo-fill-indigo-500 dark:plasmo-text-indigo-400 dark:plasmo-fill-indigo-400"
                )}
              />
              <span className="max-[1250px]:plasmo-sr-only">Select</span>
            </Button>
          </div>
          {/* mid actions */}
          <div
            className="plasmo-flex plasmo-items-center plasmo-gap-2"
            id="mid-btns">
            <div className="plasmo-flex plasmo-flex-col plasmo-text-xs plasmo-text-zinc-500 dark:plasmo-text-zinc-300 plasmo-font-mono">
              {bookmarks.length}
            </div>
            <SearchBar
              className="plasmo-w-[300px] min-[1100px]:plasmo-w-[350px] min-[1300px]:plasmo-w-[400px] "
              placeholder={`Search ${filtered.length} bookmarks...`}
              onChange={setQuery}
            />
            <TagFilterDropdown
              selected={selectedTags}
              onChange={setSelectedTags}
              onTagsChanged={handleTagsChanged}
            />
          </div>
          {/* right action btns */}
          <div className="plasmo-flex plasmo-flex-wrap pllasmo-items-center plasmo-gap-[8px]">
            <Button
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              title="Import from JSON"
              variant="navbtn">
              <Download className="plasmo-size-5 min-[1250px]:plasmo-mr-2" />
              <span className="max-[1250px]:plasmo-sr-only">Import</span>
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={handleImport}
            />
            {selectEnabled ? (
              <div className="plasmo-flex plasmo-items-center plasmo-gap-[8px]">
                <Button
                  size="sm"
                  onClick={handleExportSelected}
                  title="Export selected bookmakrs as JSON"
                  variant="navbtn"
                  className={cn(
                    selectedIds.length === 0 && "plasmo-opacity-50"
                  )}
                  disabled={isExporting}>
                  {isExporting ? (
                    <div className="plasmo-size-4 min-[1250px]:plasmo-mr-2 plasmo-animate-spin plasmo-rounded-full plasmo-border-2 plasmo-border-current plasmo-border-t-transparent" />
                  ) : (
                    <Download className="plasmo-size-5 min-[1250px]:plasmo-mr-2 plasmo-scale-y-[-1]" />
                  )}
                  <span className="max-[1250px]:plasmo-sr-only">
                    {isExporting ? "Exporting" : "Export"}
                  </span>
                </Button>
                <Button
                  size="sm"
                  onClick={handleDeleteSelected}
                  variant="destructive"
                  title="Delete selected bookmarks"
                  className={cn(
                    selectedIds.length === 0 && "plasmo-opacity-50"
                  )}
                  disabled={false}>
                  <Trash2 className="plasmo-size-5 plasmo-mr-2" /> Delete
                </Button>
              </div>
            ) : (
              <>
                <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-[8px]">
                  <Button size="sm" variant="navbtn">
                    <Heart className="min-[1250px]:plasmo-mr-2 plasmo-size-4" />
                    <span className="max-[1250px]:plasmo-sr-only">Donate</span>
                  </Button>
                  <a
                    href="https://moodmark.ardastroid.com/insperations"
                    target="_blank">
                    <Button size="sm">
                      <Sparkles className="plasmo-mr-2 plasmo-size-4" />
                      Insperation
                    </Button>
                  </a>
                </div>
              </>
            )}
          </div>
        </nav>
        {selectEnabled && (
          <div className="select-bar-anim plasmo-flex plasmo-flex-wrap plasmo-w-fit plasmo-items-center plasmo-justify-between plasmo-py-2 plasmo-px-2  plasmo-bg-zinc-100/65 dark:plasmo-bg-zinc-700/65 plasmo-backdrop-blur-lg plasmo-fixed plasmo-bottom-5 plasmo-left-1/2 -plasmo-translate-x-1/2 plasmo-z-50 plasmo-rounded-xl plasmo-shadow-[0px_0px_20px_6px_rgba(113,113,183,0.15)] dark:plasmo-shadow-[0px_0px_20px_6px_rgba(9,9,11,0.17)]">
            <div className="plasmo-text-zinc-900 dark:plasmo-text-zinc-50 plasmo-mr-1 plasmo-px-2 plasmo-text-sm plasmo-font-normal">
              <h4 className="plasmo-text-xs plasmo-opacity-70">Selected</h4>
              <h3>
                <span className="plasmo-font-bold plasmo-text-indigo-500 dark:plasmo-text-indigo-400">
                  {selectedIds.length}
                </span>{" "}
                Bookmarks
              </h3>
            </div>
            <Button onClick={toggleSelectAll} variant="navbtn">
              <Checkbox
                checked={allSelected}
                className="plasmo-mr-2 plasmo-size-[18px] !plasmo-shadow-none"
                iconClassName="plasmo-size-[14px]"
              />
              {allSelected ? "Unselect all" : "Select all"}
            </Button>
          </div>
        )}

        {showDeleteConfirm && (
          <>
            <DialogBase
              onClose={() => setShowDeleteConfirm(false)}
              wrapperClassName="plasmo-p-3 plasmo-shadow-[0px_0px_35px_10px_rgba(9,9,11,0.17)]">
              <div className="plasmo-text-xl plasmo-font-bold plasmo-text-indigo-500 dark:plasmo-text-indigo-400 plasmo-text-left plasmo-flex plasmo-flex-wrap plasmo-gap-1 plasmo-place-items-center -plasmo-ml-2 plasmo-mb-2">
                <Trash2 />
                Delete {selectedIds.length} site
                {selectedIds.length === 1 ? "" : "s"}?
              </div>
              <div className="plasmo-mb-4 plasmo-text-zinc-700 dark:plasmo-text-zinc-400 plasmo-text-sm plasmo-ml-1">
                This cannot be undone. You can export your sites first as a
                backup.
              </div>
              <div className="plasmo-flex plasmo-gap-2 plasmo-w-full plasmo-justify-end">
                <Button
                  variant="secondary"
                  onClick={() => setShowDeleteConfirm(false)}
                  type="button">
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={confirmDelete}
                  type="button">
                  Yes, delete
                </Button>
              </div>
            </DialogBase>
          </>
        )}

        {editingBookmark && (
          <EditBookmarkModal
            bookmark={editingBookmark}
            onClose={() => setEditingBookmark(null)}
            onSave={async (updated) => {
              // await removeBookmark(editingBookmark.id)
              // await addBookmark(updated)
              await updateBookmark(editingBookmark.id, updated)
              setBookmarks((prev) =>
                prev.map((bm) => (bm.id === editingBookmark.id ? updated : bm))
              )
              setEditingBookmark(null)
              showToast("Bookmark updated!", "success")
            }}
            onDelete={async (id) => {
              await removeBookmark(id)
              setBookmarks((prev) => prev.filter((bm) => bm.id !== id))
              setEditingBookmark(null)
              showToast("Bookmark deleted!", "success")
            }}
            allTags={allTags}
          />
        )}

        <main className="">
          <ReactLenis
            root
            options={{
              duration: 1.2,
              easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
              orientation: "vertical",
              smoothWheel: true,
              wheelMultiplier: 1,
              touchMultiplier: 2,
              infinite: false
            }}>
            {!isLoading && filtered.length === 0 ? (
              <NoBookmark handleImport={handleImport} />
            ) : (
              <div
                className={cn(
                  "bookmarks-container plasmo-pt-[4.7rem] plasmo-p-4 plasmo-gap-5 plasmo-px-8",
                  selectedLayout
                )}>
                {filtered.map((b) => (
                  <div key={b.id} className="bookmark plasmo-h-fit">
                    {selectEnabled && (
                      <>
                        <Checkbox
                          checked={selectedIds.includes(b.id)}
                          onCheckedChange={() => toggleSelect(b.id)}
                          wrapperClassName="plasmo-absolute plasmo-top-0 -plasmo-left-2 plasmo-z-40"
                        />
                      </>
                    )}
                    <iframe
                      src={b.url}
                      className="plasmo-border-none bookmark-iframe plasmo-relative"
                      title={b.title}
                    />

                    <div
                      className={cn(
                        "plasmo-flex plasmo-flex-col plasmo-gap-3 plasmo-mt-1 plasmo-px-2 moodmark-bookmark-content",
                        selectedLayout === "moodmark-cs-fullscreen" &&
                          "plasmo-mt-3 "
                      )}>
                      <div className=" plasmo-flex plasmo-flex-wrap w-full plasmo-place-items-center plasmo-gap-4 plasmo-justify-between">
                        <div
                          className={cn(
                            "plasmo-flex plasmo-flex-col",
                            selectedLayout === "moodmark-cs-mobile"
                              ? "plasmo-max-w-[325px]"
                              : "plasmo-max-w-[400px]"
                          )}>
                          <a
                            href={b.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="plasmo-font-semibold plasmo-text-base plasmo-text-zinc-900 dark:plasmo-text-zinc-100 plasmo-truncate">
                            {b.title || b.url}
                          </a>
                          <a
                            className="plasmo-text-sm plasmo-text-zinc-500 plasmo-truncate"
                            href={b.url}>
                            @{b.url}
                          </a>
                        </div>
                        <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-2">
                          <Button
                            onClick={async () => {
                              await updateBookmark(b.id, {
                                favourite: !b.favourite
                              })
                              setBookmarks((prev) =>
                                prev.map((bm) =>
                                  bm.id === b.id
                                    ? { ...bm, favourite: !bm.favourite }
                                    : bm
                                )
                              )
                            }}
                            title="Add to favourites"
                            variant="secondary"
                            className={cn(
                              b.favourite &&
                                "!plasmo-bg-indigo-500/25 !plasmo-text-indigo-500 dark:!plasmo-bg-indigo-400/20 dark:!plasmo-text-indigo-400"
                            )}
                            size="icon">
                            <Heart
                              className={cn(
                                "plasmo-size-4",
                                b.favourite &&
                                  "plasmo-text-indigo-500 plasmo-fill-indigo-500 dark:plasmo-fill-indigo-400 dark:plasmo-text-indigo-400"
                              )}
                              strokeWidth={2}
                            />
                          </Button>
                          <Button
                            onClick={() => setEditingBookmark(b)}
                            title="Edit bookmark"
                            variant="secondary"
                            size="icon">
                            <PencilLine className="plasmo-size-4" />
                          </Button>
                          <a href={b.url} target="_blank">
                            <Button
                              title="Go to website"
                              variant="secondary"
                              size="icon">
                              <SquareArrowOutUpRight className="plasmo-size-4" />
                            </Button>
                          </a>
                        </div>
                      </div>
                      {/* tags */}
                      {b.tags.length !== 0 && (
                        <>
                          <div className="plasmo-w-full plasmo-h-[1px] plasmo-bg-indigo-500/25"></div>
                          <div className="plasmo-flex plasmo-flex-wrap plasmo-gap-1 plasmo-mb-2">
                            {b.tags.map((tag) => (
                              <Badge
                                key={tag}
                                className="plasmo-px-2.8 plasmo-py-0.7 plasmo-cursor-pointer"
                                variant="transparent"
                                onClick={() => {
                                  setSelectedTags((prev) =>
                                    prev.includes(tag) ? prev : [...prev, tag]
                                  )
                                }}>
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ReactLenis>
        </main>
        <ToTopButton scrollToTop={scrollToTop} />
      </div>
    </div>
  )
}

export default OptionsPage
