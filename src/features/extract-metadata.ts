// Extracts og:image, title, and description from the current page
type PageMetadata = {
    title: string
    description: string
    ogImage: string
}

export function extractPageMetadata(): PageMetadata {
    const getMeta = (name: string) =>
        document.querySelector(`meta[name='${name}']`)?.getAttribute('content') ||
        document.querySelector(`meta[property='${name}']`)?.getAttribute('content') ||
        ''

    const title = document.title || document.querySelector("title")?.textContent || ""
    const description = getMeta('description') || getMeta('og:description') || ''
    const ogImage = getMeta('og:image') || ''

    return { title, description, ogImage }
}

export type { PageMetadata } 