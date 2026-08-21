
export type PageMetadata = {
    title: string
    description: string
    ogImage: string
}
export type Bookmark = PageMetadata & {
    id: string; // uuid or url hash
    url: string;
    tags: string[];
    createdAt: number;
    favourite: boolean;
};