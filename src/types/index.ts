export type Visibility = "public" | "private";
export type SortOption = "newest" | "oldest" | "updated";

export interface Resource {
  id: string;
  title: string;
  url: string;
  typeId: string;
  imagePath: string | null;
  tags: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  deadline?: string | null;
}

export interface ResourceType {
  id: string;
  name: string;
  slug: string;
  icon: IconName;
  createdAt: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface LocalState {
  resources: Resource[];
  tags: Tag[];
  types: ResourceType[];
}

export interface ResourceDraft {
  title: string;
  url: string;
  typeId: string;
  imagePath: string | null;
  tags: string[];
  isPublic: boolean;
  deadline?: string | null;
}

export interface Filters {
  query: string;
  typeId: string;
  tagIds: string[];
  sort: SortOption;
}

export interface Session {
  email: string;
  signedInAt: string;
}

export type IconName =
  | "youtube"
  | "globe"
  | "file"
  | "user"
  | "bookmark"
  | "book-open"
  | "briefcase"
  | "camera"
  | "code"
  | "heart"
  | "image"
  | "link"
  | "music"
  | "pen-tool"
  | "rss"
  | "star"
  | "terminal"
  | "video";

export const ICON_OPTIONS: Array<{ value: IconName; label: string }> = [
  { value: "youtube", label: "YouTube" },
  { value: "globe", label: "Globe" },
  { value: "file", label: "File" },
  { value: "user", label: "Person" },
  { value: "bookmark", label: "Bookmark" },
  { value: "book-open", label: "Book" },
  { value: "briefcase", label: "Briefcase" },
  { value: "camera", label: "Camera" },
  { value: "code", label: "Code" },
  { value: "heart", label: "Heart" },
  { value: "image", label: "Image" },
  { value: "link", label: "Link" },
  { value: "music", label: "Music" },
  { value: "pen-tool", label: "Pen" },
  { value: "rss", label: "RSS" },
  { value: "star", label: "Star" },
  { value: "terminal", label: "Terminal" },
  { value: "video", label: "Video" },
];
