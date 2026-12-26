type TAuthor = {
  name: string;
  url: string;
};

type TRobots = { index: boolean; follow: boolean };

type TOgImage = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export type TSiteData = {
  name: string;
  publisher: string;
  baseUrl: string;
  description: string;
  ogImage: TOgImage;
  metadataColor: string;
  author: TAuthor;
  keywords: string[];
  robotsDefault: TRobots;
};

export type TtwitterMetaData = {
  card: "summary_large_image" | "summary" | "app" | "player";
  creator: string;
};

type TIconDescriptor = {
  url: string;
  type?: string;
  sizes?: string;
};

export type TMetadataIcons = {
  icon: TIconDescriptor[];
  shortcut: string;
  apple: TIconDescriptor[];
};

export type MetadataProps = {
  url?: string | URL;
  title?: string;
  description?: string;
  robots?: TRobots;
  ogTitle?: string;
  ogImage?: TOgImage;
  keywords?: string[];
  author?: TAuthor;
  titleSuffix?: boolean;
};
