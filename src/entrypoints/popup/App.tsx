import { useEffect, useRef, useState } from "react";
import {
	FolderOpen,
	Grid2x2Check,
	Moon,
	Pencil,
	Plus,
	RotateCcw,
	Sparkles,
	Sun,
	Trash,
	Bookmark as BookmarkIcon,
} from "lucide-react";
import { badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuGroup,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useTheme } from "@/hooks/use-theme";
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
import { openMoodmarks } from "@/lib/moodmarks-tab";
import { cn } from "@/lib/utils";
import type { Bookmark, PageMetadata } from "@/types";
import bgPopupDark from "~/assets/bg-popup-dark.jpg";
import bgPopupLight from "~/assets/bg-popup-light.jpg";

const EMPTY_META: PageMetadata = { title: "", description: "", ogImage: "" };

const getPageMetadata = async (tabId: number): Promise<PageMetadata> => {
	try {
		const response = await browser.tabs.sendMessage(tabId, {
			type: "moodmark_extract_metadata",
		});
		return response ?? EMPTY_META;
	} catch {
		return EMPTY_META;
	}
};

const sortedTagKey = (tags: string[]) => [...tags].sort().join(",");

const TagPill = ({
	tag,
	selected,
	editing,
	onClick,
	onEdit,
	onDelete,
	onRename,
	onCancelEdit,
}: {
	tag: string;
	selected: boolean;
	editing: boolean;
	onClick: () => void;
	onEdit: () => void;
	onDelete: () => void;
	onRename: (next: string) => void;
	onCancelEdit: () => void;
}) => {
	const [draft, setDraft] = useState(tag);
	const [menuOpen, setMenuOpen] = useState(false);
	const skipCloseFocusRef = useRef(false);
	const ignoreBlurRef = useRef(false);

	useEffect(() => {
		setDraft(tag);
		ignoreBlurRef.current = false;
		setMenuOpen(false);
	}, [tag, editing]);

	const commitRename = () => {
		const next = draft.trim();
		if (!next || next === tag) {
			onCancelEdit();
			return;
		}
		onRename(next);
	};

	if (editing) {
		return (
			<span
				className={cn(
					badgeVariants({ variant: selected ? "default" : "secondary" }),
					"min-w-8 cursor-text text-[11px]",
					selected && "font-bold",
				)}
			>
				<span className="relative inline-block">
					<span aria-hidden className="invisible whitespace-pre">
						{draft || " "}
					</span>
					<input
						autoFocus
						aria-label={`Rename tag ${tag}`}
						value={draft}
						className="leading-inherit absolute inset-0 size-full border-0 p-0 font-[inherit] text-[length:inherit] outline-none"
						onChange={(e) => setDraft(e.target.value)}
						onBlur={() => {
							if (ignoreBlurRef.current) return;
							commitRename();
						}}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								e.currentTarget.blur();
							}
							if (e.key === "Escape") {
								e.preventDefault();
								ignoreBlurRef.current = true;
								onCancelEdit();
							}
						}}
					/>
				</span>
			</span>
		);
	}

	return (
		<ContextMenu onOpenChange={setMenuOpen}>
			<ContextMenuTrigger asChild>
				<button
					type="button"
					onClick={onClick}
					className={cn(
						badgeVariants({ variant: selected ? "default" : "secondary" }),
						"text-[11px]",
						selected && "font-bold",
						menuOpen && "opacity-40",
					)}
				>
					{tag}
				</button>
			</ContextMenuTrigger>
			<ContextMenuContent
				onCloseAutoFocus={(event) => {
					if (skipCloseFocusRef.current) {
						event.preventDefault();
						skipCloseFocusRef.current = false;
					}
				}}
			>
				<ContextMenuGroup>
					<ContextMenuItem
						onSelect={() => {
							skipCloseFocusRef.current = true;
							onEdit();
						}}
					>
						<Pencil />
						Edit
					</ContextMenuItem>
					<ContextMenuItem variant="destructive" onSelect={onDelete}>
						<Trash />
						Delete
					</ContextMenuItem>
				</ContextMenuGroup>
			</ContextMenuContent>
		</ContextMenu>
	);
};

const App = () => {
	const { dark, toggle } = useTheme();
	const [allTags, setAllTags] = useState<string[]>([]);
	const [selectedTags, setSelectedTags] = useState<string[]>([]);
	const [customTag, setCustomTag] = useState("");
	const [editingTag, setEditingTag] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [meta, setMeta] = useState<PageMetadata>(EMPTY_META);
	const [bookmarked, setBookmarked] = useState(false);
	const [existingBookmark, setExistingBookmark] = useState<Bookmark | null>(
		null,
	);
	const [url, setUrl] = useState("");
	const [totalBookmarks, setTotalBookmarks] = useState(0);

	const tagsChanged = existingBookmark
		? sortedTagKey(selectedTags) !== sortedTagKey(existingBookmark.tags)
		: false;

	const refreshTags = async () => {
		setAllTags(await getTags());
	};

	const syncBookmarkState = async (currentUrl: string) => {
		const bookmarks = await getBookmarks();
		setTotalBookmarks(bookmarks.length);
		const found = bookmarks.find((b) => b.url === currentUrl);
		if (found) {
			setExistingBookmark(found);
			setSelectedTags(found.tags);
			setBookmarked(true);
			return;
		}
		setExistingBookmark(null);
		setBookmarked(false);
	};

	useEffect(() => {
		const loadPopup = async () => {
			const [tab] = await browser.tabs.query({
				active: true,
				currentWindow: true,
			});
			const currentUrl = tab?.url ?? "";
			setUrl(currentUrl);

			const [tags, bookmarks] = await Promise.all([getTags(), getBookmarks()]);
			setAllTags(tags);
			setTotalBookmarks(bookmarks.length);

			const found = bookmarks.find((b) => b.url === currentUrl);
			if (found) {
				setExistingBookmark(found);
				setSelectedTags(found.tags);
				setBookmarked(true);
			}

			if (tab?.id != null) setMeta(await getPageMetadata(tab.id));
		};

		void loadPopup();
	}, []);

	useEffect(() => {
		const handleFocus = () => {
			void refreshTags();
		};
		window.addEventListener("focus", handleFocus);
		return () => window.removeEventListener("focus", handleFocus);
	}, []);

	useEffect(() => {
		const handleStorageChange = (
			changes: { [key: string]: Browser.storage.StorageChange },
			area: string,
		) => {
			if (area !== "local") return;
			if (changes.moodmark_tags) void refreshTags();
			if (changes.moodmark_bookmarks && url) {
				void syncBookmarkState(url);
			}
		};

		browser.storage.onChanged.addListener(handleStorageChange);
		return () => browser.storage.onChanged.removeListener(handleStorageChange);
	}, [url]);

	const handleTagToggle = (tag: string) => {
		setSelectedTags((tags) =>
			tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag],
		);
	};

	const handleDeleteTag = async (tag: string) => {
		await removeTag(tag);
		setAllTags(await getTags());
		setSelectedTags((tags) => tags.filter((t) => t !== tag));
		if (editingTag === tag) setEditingTag(null);
	};

	const handleRenameTag = async (from: string, to: string) => {
		const next = to.trim();
		if (!next || next === from) {
			setEditingTag(null);
			return;
		}
		await renameTag(from, next);
		setAllTags(await getTags());
		setSelectedTags((tags) => {
			if (!tags.includes(from)) return tags;
			return tags
				.map((t) => (t === from ? next : t))
				.filter((t, i, list) => list.indexOf(t) === i);
		});
		setEditingTag(null);
	};

	const handleAddTag = async () => {
		const tag = customTag.trim();
		if (!tag) return;
		await addTag(tag);
		setAllTags(await getTags());
		setSelectedTags((tags) => (tags.includes(tag) ? tags : [...tags, tag]));
		setCustomTag("");
	};

	const handleBookmark = async () => {
		setLoading(true);
		const bookmark: Bookmark = {
			id: url,
			url,
			title: meta.title,
			description: meta.description,
			tags: selectedTags,
			ogImage: meta.ogImage,
			createdAt: Date.now(),
			favourite: false,
		};
		await addBookmark(bookmark);
		await syncBookmarkState(url);
		setLoading(false);
	};

	const handleUpdate = async () => {
		if (!existingBookmark) return;
		setLoading(true);
		await updateBookmark(existingBookmark.id, { tags: selectedTags });
		setExistingBookmark({ ...existingBookmark, tags: selectedTags });
		setLoading(false);
	};

	const handleDelete = async () => {
		if (!existingBookmark) return;
		setLoading(true);
		await removeBookmark(existingBookmark.id);
		await syncBookmarkState(url);
		setSelectedTags([]);
		setLoading(false);
	};

	const handleOpenMoodmarks = () => void openMoodmarks("board");
	const handleOpenExplore = () => void openMoodmarks("explore");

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
				{allTags.map((tag) => (
					<TagPill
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

			<div className="mb-6 flex gap-1">
				{existingBookmark ? (
					<>
						<Button
							className={cn(
								"flex-1",
								bookmarked &&
									!tagsChanged &&
									// "pointer-events-none bg-[#007757] text-[#09cf8a] !opacity-60 dark:bg-[#0a765a]/40 dark:text-[#219c7b]",
									"pointer-events-none",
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
						disabled={loading || bookmarked}
						size="lg"
					>
						{bookmarked ? (
							<>
								<Grid2x2Check data-icon="inline-start" />
								Moodmarked!
							</>
						) : loading ? (
							"Saving..."
						) : (
							<>
								<BookmarkIcon data-icon="inline-start" />
								Mookmark it
							</>
						)}
					</Button>
				)}
			</div>

			<div className="flex flex-col gap-2">
				<Button
					variant="popupSecondary"
					size="lg"
					onClick={handleOpenMoodmarks}
				>
					<FolderOpen data-icon="inline-start" />
					Open bookmarks
				</Button>
				<Button
					variant="popupSecondary"
					size="lg"
					onClick={handleOpenExplore}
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
