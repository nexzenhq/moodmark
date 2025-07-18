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
}

// Storage keys
const BOOKMARKS_KEY = "moodmark_bookmarks"
const TAGS_KEY = "moodmark_tags"

// Get all bookmarks
export async function getBookmarks(): Promise<Bookmark[]> {
    return (await storage.get<Bookmark[]>(BOOKMARKS_KEY)) || []
}

// Add a new bookmark
export async function addBookmark(b: Bookmark): Promise<void> {
    const bookmarks = await getBookmarks()
    bookmarks.push(b)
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
    return (await storage.get<string[]>(TAGS_KEY)) || []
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
}

export async function clearAllData(): Promise<void> {
    await storage.set(BOOKMARKS_KEY, [])
    await storage.set(TAGS_KEY, [])
} 