// src/features/bookmark-storage.ts
import { Storage } from "@plasmohq/storage"

const storage = new Storage({ area: "local" })
export { storage }

export type Bookmark = {
    id: string // uuid or url hash
    url: string
    title: string
    description: string
    tags: string[]
    ogImage: string
    createdAt: number
    favourite: boolean // NEW
}

// Storage keys
const BOOKMARKS_KEY = "moodmark_bookmarks"
const TAGS_KEY = "moodmark_tags"

// Default tags that come with the extension
const DEFAULT_TAGS = [
    "work",
    "personal",
    "research",
    "tutorial",
    "inspiration",
    "tools",
    "news",
    "entertainment",
    "shopping",
    "health",
    "finance",
    "travel",
    "cooking",
    "fitness",
    "music",
    "books",
    "movies",
    "games",
    "tech",
    "design"
]

// Get all bookmarks
export async function getBookmarks(): Promise<Bookmark[]> {
    const raw = (await storage.get<Bookmark[]>(BOOKMARKS_KEY)) || []
    // Patch legacy bookmarks to include favourite
    return raw.map(b => ({ ...b, favourite: b.favourite ?? false }))
}

// Add a new bookmark
export async function addBookmark(b: Bookmark): Promise<void> {
    const bookmarks = await getBookmarks()
    bookmarks.push({ ...b, favourite: b.favourite ?? false })
    await storage.set(BOOKMARKS_KEY, bookmarks)
    // Sync tags
    const tags = await getTags()
    let changed = false
    for (const tag of b.tags) {
        if (!tags.includes(tag)) {
            tags.push(tag)
            changed = true
        }
    }
    if (changed) await storage.set(TAGS_KEY, tags)
}

// Remove a bookmark by id
export async function removeBookmark(id: string): Promise<void> {
    const bookmarks = await getBookmarks()
    await storage.set(BOOKMARKS_KEY, bookmarks.filter(b => b.id !== id))
}

// Update a bookmark by id
export async function updateBookmark(id: string, update: Partial<Bookmark>): Promise<void> {
    const bookmarks = await getBookmarks()
    const idx = bookmarks.findIndex(b => b.id === id)
    if (idx !== -1) {
        bookmarks[idx] = { ...bookmarks[idx], ...update }
        // Patch favourite for legacy
        if (bookmarks[idx].favourite === undefined) bookmarks[idx].favourite = false
        await storage.set(BOOKMARKS_KEY, bookmarks)
        // Sync tags
        const tags = await getTags()
        let changed = false
        const newTags = (update.tags || bookmarks[idx].tags) || []
        for (const tag of newTags) {
            if (!tags.includes(tag)) {
                tags.push(tag)
                changed = true
            }
        }
        if (changed) await storage.set(TAGS_KEY, tags)
    }
}

// Get all tags
export async function getTags(): Promise<string[]> {
    const storedTags = await storage.get<string[]>(TAGS_KEY)
    if (storedTags === null || storedTags === undefined) {
        // First time - initialize with default tags
        await storage.set(TAGS_KEY, DEFAULT_TAGS)
        return DEFAULT_TAGS
    }
    return storedTags
}

// Add a tag
export async function addTag(tag: string): Promise<void> {
    const tags = await getTags()
    if (!tags.includes(tag)) tags.push(tag)
    await storage.set(TAGS_KEY, tags)
}

// Remove a tag
export async function removeTag(tag: string): Promise<void> {
    const tags = await getTags()
    await storage.set(TAGS_KEY, tags.filter(t => t !== tag))

    // Remove tag from all bookmarks
    const bookmarks = await getBookmarks()
    let bookmarksChanged = false
    for (const bookmark of bookmarks) {
        if (bookmark.tags.includes(tag)) {
            bookmark.tags = bookmark.tags.filter(t => t !== tag)
            bookmarksChanged = true
        }
    }
    if (bookmarksChanged) {
        await storage.set(BOOKMARKS_KEY, bookmarks)
    }
}

export async function clearAllData(): Promise<void> {
    await storage.set(BOOKMARKS_KEY, [])
    await storage.set(TAGS_KEY, [])
}

// Reset tags to default
export async function resetTagsToDefault(): Promise<void> {
    await storage.set(TAGS_KEY, DEFAULT_TAGS)
}

// Check if a tag is a default tag
export function isDefaultTag(tag: string): boolean {
    return DEFAULT_TAGS.includes(tag)
}

// Get default tags
export function getDefaultTags(): string[] {
    return [...DEFAULT_TAGS]
} 