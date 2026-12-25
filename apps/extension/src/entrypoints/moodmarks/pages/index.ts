import type { ComponentType } from "react";
import type {
  MoodmarkPageMetadata,
  MoodmarkPageModule,
} from "@/types/page-types";

export type {
  MoodmarkPageIconName,
  MoodmarkPageMetadata,
} from "@/types/page-types";

export type PageDefinition = Readonly<
  MoodmarkPageMetadata & {
    path: string;
    View: ComponentType;
    Actions: ComponentType;
  }
>;

const modules = import.meta.glob<MoodmarkPageModule>("./**/[A-Z]*.{tsx,jsx}", {
  eager: true,
});

const EmptyActions = () => null;

const createPageDefinition = (
  path: string,
  module: MoodmarkPageModule,
): PageDefinition => {
  if (!module.default)
    throw new Error(`Page "${path}" must have a default export.`);
  if (!module.page)
    throw new Error(`Page "${path}" must export page metadata.`);
  if (!module.page.id || !module.page.label)
    throw new Error(`Page "${path}" has invalid page metadata.`);

  return Object.freeze({
    order: 0,
    showInMenu: true,
    ...module.page,
    path,
    View: module.default,
    Actions: module.PageActions ?? EmptyActions,
  });
};

export const PAGES = Object.entries(modules)
  .map(([path, module]) => createPageDefinition(path, module))
  .sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.label.localeCompare(b.label),
  );

if (PAGES.length === 0)
  throw new Error(
    "No pages found. Add a capitalized .tsx file with a default export and page metadata.",
  );

const duplicateIds = PAGES.filter(
  (page, index) => PAGES.findIndex(({ id }) => id === page.id) !== index,
).map(({ id }) => id);

if (duplicateIds.length > 0)
  throw new Error(
    `Duplicate page ids: ${[...new Set(duplicateIds)].join(", ")}`,
  );

const explicitDefaults = PAGES.filter((page) => page.default);

if (explicitDefaults.length > 1)
  throw new Error(
    `Only one page can be the default: ${explicitDefaults
      .map(({ id }) => id)
      .join(", ")}`,
  );

export const DEFAULT_PAGE = explicitDefaults[0] ?? PAGES[0]!;
export const PAGE_IDS = PAGES.map(({ id }) => id);
export type Page = string;

export const isPage = (value: unknown): value is Page =>
  typeof value === "string" && PAGE_IDS.includes(value);

export const getPage = (id: Page) => {
  const page = PAGES.find((candidate) => candidate.id === id);
  if (!page) throw new Error(`Unknown page "${id}".`);
  return page;
};
