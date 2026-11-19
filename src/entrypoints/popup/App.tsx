import { useCallback, useEffect, useRef, useState } from "react";
import {
	FolderOpen,
	Grid2x2Check,
	Heart,
	Moon,
	Plus,
	RotateCcw,
	Sparkles,
	Sun,
	Trash,
	Bookmark as BookmarkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { badgeVariants } from "@/components/ui/badge";
import { InteractivePill } from "@/components/interactive-pill";
import { Logo } from "@/components/logo";
import { useTheme } from "@/hooks/use-theme";
import { extractPageMetadata } from "@/lib/bookmarks/extract-metadata";
import { isUsableFaviconUrl } from "@/lib/bookmarks/favicon";
import {
	addBookmark,
	addTag,
	getBookmarks,
	getTags,
	removeBookmark,
	removeTag,
	renameTag,
	updateBookmark,
} from "@/lib/bookmarks/storage";
import {
	findCanonicalTag,
	hasTag,
	replaceTagName,
	tagsMatch,
	toggleTag,
} from "@/lib/bookmarks/tags";
import { openMoodmarks } from "@/lib/open-moodmarks";
import { cn } from "@/lib/utils";
import type { Bookmark, PageMetadata } from "@/types";
import bgPopupDark from "~/assets/bg-popup-dark.jpg";
import bgPopupLight from "~/assets/bg-popup-light.jpg";

const EMPTY_META: PageMetadata = {
	title: "",
	description: "",
	ogImage: "",
	favicon: "",
};

const METADATA_TIMEOUT_MS = 1500;

const asString = (value: unknown) => (typeof value === "string" ? value : "");

// Injects the extractor into the tab on demand. Restricted pages (chrome://,
// the Web Store, file:// without access, PDFs) reject the injection; those
// fall back to empty metadata and the tab's own URL, title, and favicon.
const getPageMetadata = async (tabId: number): Promise<PageMetadata> => {
	let timer: number | undefined;
	try {
		const injection = browser.scripting.executeScript({
			target: { tabId },
			func: extractPageMetadata,
			injectImmediately: true,
		});
		const timeout = new Promise<undefined>((resolve) => {
			timer = window.setTimeout(resolve, METADATA_TIMEOUT_MS);
		});
		const results = await Promise.race([injection, timeout]);
		const result = results?.[0]?.result as Partial<PageMetadata> | undefined;
		if (!result || typeof result !== "object") return EMPTY_META;
		return {
			title: asString(result.title),
			description: asString(result.description),
			ogImage: asString(result.ogImage),
			favicon: asString(result.favicon),
		};
	} catch {
		return EMPTY_META;
	} finally {
		window.clearTimeout(timer);
	}
};

const sortedTagKey = (tags: string[]) => [...tags].sort().join(",");

const App = () => {
	const { dark, toggle } = useTheme();
	const [allTags, setAllTags] = useState<string[]>([]);
	const [selectedTags, setSelectedTags] = useState<string[]>([]);
	const [favourite, setFavourite] = useState(false);
	const [customTag, setCustomTag] = useState("");
	const [editingTag, setEditingTag] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [meta, setMeta] = useState<PageMetadata>(EMPTY_META);
	const [existingBookmark, setExistingBookmark] = useState<Bookmark | null>(
		null,
	);
	const [url, setUrl] = useState("");
	const [totalBookmarks, setTotalBookmarks] = useState(0);
	const syncRequestRef = useRef(0);

	const tagsChanged = existingBookmark
		? sortedTagKey(selectedTags) !== sortedTagKey(existingBookmark.tags) ||
			favourite !== existingBookmark.favourite
		: false;

	const refreshTags = useCallback(async () => {
		const tags = await getTags();
		setAllTags(tags);
		return tags;
	}, []);

	const syncBookmarkState = useCallback(async (currentUrl: string) => {
		const requestId = ++syncRequestRef.current;
		const bookmarks = await getBookmarks();
		if (requestId !== syncRequestRef.current) return;

		setTotalBookmarks(bookmarks.length);
		const found = bookmarks.find((b) => b.url === currentUrl);
		if (found) {
			setExistingBookmark(found);
			setSelectedTags(found.tags);
			setFavourite(found.favourite);
			return;
		}
		setExistingBookmark(null);
		setFavourite(false);
	}, []);

	const reportError = useCallback((message: string, cause: unknown) => {
		console.error(message, cause);
		setError(message);
	}, []);

	useEffect(() => {
		const loadPopup = async () => {
			try {
				const tabPromise = browser.tabs.query({
					active: true,
					currentWindow: true,
				});
				const tagsPromise = getTags();
				const bookmarksPromise = getBookmarks();
				const [tab] = await tabPromise;
				const metadataPromise =
					tab?.id != null ? getPageMetadata(tab.id) : EMPTY_META;
				const [tags, bookmarks, pageMeta] = await Promise.all([
					tagsPromise,
					bookmarksPromise,
					metadataPromise,
				]);
				const currentUrl = tab?.url ?? "";
				const metadata: PageMetadata = {
					...pageMeta,
					title: pageMeta.title || tab?.title || "",
					favicon: isUsableFaviconUrl(pageMeta.favicon)
						? pageMeta.favicon
						: isUsableFaviconUrl(tab?.favIconUrl)
							? tab.favIconUrl
							: "",
				};
				const found = bookmarks.find((bookmark) => bookmark.url === currentUrl);

				setUrl(currentUrl);
				setAllTags(tags);
				setTotalBookmarks(bookmarks.length);
				setExistingBookmark(found ?? null);
				setSelectedTags(found?.tags ?? []);
				setFavourite(found?.favourite ?? false);
				setMeta(metadata);
			} catch (cause) {
				reportError("Could not load your Moodmark data.", cause);
			} finally {
				setReady(true);
			}
		};

		void loadPopup();
	}, [reportError]);

	useEffect(() => {
		const handleFocus = () => {
			void refreshTags().catch((cause) =>
				reportError("Could not refresh tags.", cause),
			);
		};
		window.addEventListener("focus", handleFocus);
		return () => window.removeEventListener("focus", handleFocus);
	}, [refreshTags, reportError]);

	useEffect(() => {
		const handleStorageChange = (
			changes: { [key: string]: Browser.storage.StorageChange },
			area: string,
		) => {
			if (area !== "local") return;
			if (changes.moodmark_tags) {
				void refreshTags().catch((cause) =>
					reportError("Could not refresh tags.", cause),
				);
			}
			if (changes.moodmark_bookmarks && url) {
				void syncBookmarkState(url).catch((cause) =>
					reportError("Could not refresh bookmarks.", cause),
				);
			}
		};

		browser.storage.onChanged.addListener(handleStorageChange);
		return () => browser.storage.onChanged.removeListener(handleStorageChange);
	}, [refreshTags, reportError, syncBookmarkState, url]);

	const handleTagToggle = (tag: string) => {
		setSelectedTags((tags) => toggleTag(tags, tag));
	};

	const handleDeleteTag = async (tag: string) => {
		try {
			await removeTag(tag);
			await refreshTags();
			setSelectedTags((tags) => tags.filter((t) => !tagsMatch(t, tag)));
			if (editingTag === tag) setEditingTag(null);
		} catch (cause) {
			reportError(`Could not delete the "${tag}" tag.`, cause);
		}
	};

	const handleRenameTag = async (from: string, to: string) => {
		const next = to.trim();
		if (!next || next === from) {
			setEditingTag(null);
			return;
		}
		try {
			await renameTag(from, next);
			await refreshTags();
			setSelectedTags((tags) =>
				hasTag(tags, from) ? replaceTagName(tags, from, next) : tags,
			);
			setEditingTag(null);
		} catch (cause) {
			reportError(`Could not rename the "${from}" tag.`, cause);
		}
	};

	const handleAddTag = async () => {
		const tag = customTag.trim();
		if (!tag) return;
		try {
			await addTag(tag);
			const vocabulary = await refreshTags();
			const canonical = findCanonicalTag(vocabulary, tag) ?? tag;
			setSelectedTags((tags) =>
				hasTag(tags, canonical) ? tags : [...tags, canonical],
			);
			setCustomTag("");
		} catch (cause) {
			reportError(`Could not add the "${tag}" tag.`, cause);
		}
	};

	const handleBookmark = async () => {
		setLoading(true);
		setError(null);
		try {
			const bookmark: Bookmark = {
				id: url,
				url,
				title: meta.title,
				description: meta.description,
				tags: selectedTags,
				ogImage: meta.ogImage,
				favicon: meta.favicon,
				createdAt: Date.now(),
				favourite,
			};
			await addBookmark(bookmark);
			await syncBookmarkState(url);
		} catch (cause) {
			reportError("Could not save this bookmark.", cause);
		} finally {
			setLoading(false);
		}
	};

	const handleUpdate = async () => {
		if (!existingBookmark) return;
		setLoading(true);
		setError(null);
		try {
			await updateBookmark(existingBookmark.id, {
				tags: selectedTags,
				favourite,
			});
			setExistingBookmark((bookmark) =>
				bookmark ? { ...bookmark, tags: selectedTags, favourite } : null,
			);
		} catch (cause) {
			reportError("Could not update this bookmark.", cause);
		} finally {
			setLoading(false);
		}
	};

	const handleDelete = async () => {
		if (!existingBookmark) return;
		setLoading(true);
		setError(null);
		try {
			await removeBookmark(existingBookmark.id);
			await syncBookmarkState(url);
			setSelectedTags([]);
			setFavourite(false);
		} catch (cause) {
			reportError("Could not delete this bookmark.", cause);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div
			className="flex w-96 max-w-[320px] flex-col bg-cover bg-position-[center_30%] bg-no-repeat p-5 text-foreground"
			style={{
				backgroundImage: `url(${dark ? bgPopupDark : bgPopupLight})`,
			}}
		>
			<div className="mb-5 flex items-center justify-between gap-4">
				<div className="flex items-center">
					<Logo
						className={cn(
							"mr-1.5 size-6",
							existingBookmark ? "text-[#0a765a]" : "text-primary",
						)}
					/>
					<span className="font-instrument text-xl font-medium italic">
						Moodmark
					</span>
					<span className="mr-1 text-xl font-extrabold text-primary">.</span>
					<span className="mt-1.5 text-xs font-semibold tracking-tighter opacity-50">
						(<span className="mr-0.5">{totalBookmarks}</span>stored)
					</span>
				</div>
				<Button
					onClick={toggle}
					size="icon"
					variant="ghost"
					aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
				>
					{dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
				</Button>
			</div>

			<div className="mb-2 flex flex-wrap gap-1">
				{ready ? (
					<button
						type="button"
						onClick={() => setFavourite((value) => !value)}
						aria-pressed={favourite}
						className={cn(
							badgeVariants({ variant: favourite ? "default" : "secondary" }),
							"px-3 [&>svg]:size-3!",
							favourite && "px-[13px] font-bold",
						)}
					>
						<Heart className={cn(favourite && "fill-current")} />
						<span className="sr-only">Favourite</span>
					</button>
				) : null}
				{allTags.map((tag) => (
					<InteractivePill
						key={tag}
						tag={tag}
						selected={selectedTags.includes(tag)}
						editing={editingTag === tag}
						onClick={() => handleTagToggle(tag)}
						onEdit={() => setEditingTag(tag)}
						onDelete={() => void handleDeleteTag(tag)}
						onRename={(next) => void handleRenameTag(tag, next)}
						onCancelEdit={() => setEditingTag(null)}
					/>
				))}
			</div>

			<div className="mb-6 flex gap-1">
				<Input
					className="flex-1"
					aria-label="Add custom tag"
					placeholder="Add custom tag"
					value={customTag}
					onChange={(e) => setCustomTag(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && void handleAddTag()}
				/>
				<Button
					size="icon"
					className="size-8"
					onClick={() => void handleAddTag()}
					aria-label="Add new tag"
				>
					<Plus />
				</Button>
			</div>

			{error ? (
				<p className="mb-4 text-xs text-destructive" role="alert">
					{error}
				</p>
			) : null}

			<div className="mb-6 flex gap-1">
				{existingBookmark ? (
					<>
						<Button
							className={cn(
								"flex-1",
								!tagsChanged &&
									"pointer-events-none bg-emerald-800 text-emerald-500 dark:bg-emerald-600/25 dark:text-emerald-500/80",
							)}
							variant={tagsChanged ? "default" : "secondary"}
							onClick={() => void handleUpdate()}
							disabled={loading || !tagsChanged}
							size="lg"
						>
							{tagsChanged ? (
								<>
									<RotateCcw data-icon="inline-start" />
									Update
								</>
							) : (
								<>
									<Grid2x2Check data-icon="inline-start" />
									Moodmarked!
								</>
							)}
						</Button>
						<Button
							size="lg"
							variant="destructive"
							onClick={() => void handleDelete()}
							disabled={loading}
							aria-label="Delete bookmark"
						>
							<Trash />
						</Button>
					</>
				) : (
					<Button
						className="flex-1"
						onClick={() => void handleBookmark()}
						disabled={loading || !url}
						size="lg"
					>
						{loading ? (
							"Saving..."
						) : (
							<>
								<BookmarkIcon data-icon="inline-start" />
								Moodmark it
							</>
						)}
					</Button>
				)}
			</div>

			<div className="flex flex-col gap-2">
				<Button
					variant="popupSecondary"
					size="lg"
					onClick={() => void openMoodmarks("board")}
				>
					<FolderOpen data-icon="inline-start" />
					Open bookmarks
				</Button>
				<Button
					variant="popupSecondary"
					size="lg"
					onClick={() => void openMoodmarks("explore")}
					type="button"
				>
					<Sparkles data-icon="inline-start" />
					Find Inspiration
				</Button>
			</div>
		</div>
	);
};

export default App;
