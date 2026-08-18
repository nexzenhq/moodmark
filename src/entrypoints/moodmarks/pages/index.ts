import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { PageMetadata, PageModule } from "@/types/page-types";

export type { PageIconName, PageMetadata } from "@/types/page-types";

export type PageDefinition = Readonly<
	PageMetadata & {
		path: string;
		View: LazyExoticComponent<ComponentType>;
		Actions: LazyExoticComponent<ComponentType>;
	}
>;

const metadataModules = import.meta.glob<PageMetadata>(
	"./**/[A-Z]*.{tsx,jsx}",
	{
		eager: true,
		import: "page",
		query: "?page-meta",
	},
);

const moduleLoaders = import.meta.glob<PageModule>("./**/[A-Z]*.{tsx,jsx}");

const EmptyActions = () => null;

const createPageDefinition = (
	path: string,
	metadata: PageMetadata,
): PageDefinition => {
	const load = moduleLoaders[path];
	if (!load) throw new Error(`No page loader was generated for "${path}".`);
	if (!metadata) throw new Error(`Page "${path}" must export page metadata.`);
	if (!metadata.id || !metadata.label) throw new Error(`Page "${path}" has invalid page metadata.`);


	return Object.freeze({
		order: 0,
		showInMenu: true,
		...metadata,
		path,
		View: lazy(async () => {
			const module = await load();
			if (!module.default) throw new Error(`Page "${path}" must have a default export.`);
			return { default: module.default };
		}),
		Actions: lazy(async () => {
			const module = await load();
			return { default: module.PageActions ?? EmptyActions };
		}),
	});
};

export const PAGES = Object.entries(metadataModules)
	.map(([path, metadata]) => createPageDefinition(path, metadata))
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
