import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
	Check,
	Download,
	ImagePlus,
	Moon,
	Pencil,
	RotateCcw,
	Sun,
	Trash2,
	Upload,
	X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SiteFavicon } from "@/components/moodmarks/site-favicon";
import { useTheme } from "@/hooks/use-theme";
import {
	downloadBookmarksJson,
	getBookmarks,
	getTags,
	importBookmarks,
	parseBookmarks,
	removeTag,
	renameTag,
	resetBookmarks,
	resetTagsToDefault,
} from "@/lib/bookmarks/storage";
import {
	DEFAULT_BACKGROUND,
	getBackgroundPreferences,
	getDefaultOpenTags,
	resetBackgroundPreferences,
	setBackgroundPreferences,
	setDefaultOpenTags,
	type BackgroundPosition,
	type BackgroundPreferences,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import type { Bookmark } from "@/types";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
	id: "settings",
	label: "Settings",
	icon: "settings",
	order: 30,
} satisfies MoodmarkPageMetadata;

type PendingReset = "bookmarks" | "tags" | null;
type BackgroundMode = "light" | "dark";

const SettingsPage = () => {
	const { dark, toggle } = useTheme();
	const [tags, setTags] = useState<string[]>([]);
	const [defaultTags, setDefaultTags] = useState<string[]>([]);
	const [background, setBackground] =
		useState<BackgroundPreferences>(DEFAULT_BACKGROUND);
	const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>(
		dark ? "dark" : "light",
	);
	const [editingTag, setEditingTag] = useState<string | null>(null);
	const [tagDraft, setTagDraft] = useState("");
	const [deletingTag, setDeletingTag] = useState<string | null>(null);
	const [deleteAffectedCount, setDeleteAffectedCount] = useState(0);
	const [pendingReset, setPendingReset] = useState<PendingReset>(null);
	const [busy, setBusy] = useState(false);
	const [importOpen, setImportOpen] = useState(false);
	const [importBookmarksList, setImportBookmarksList] = useState<Bookmark[]>(
		[],
	);
	const [existingIds, setExistingIds] = useState<Set<string>>(new Set());
	const [selectedImportIds, setSelectedImportIds] = useState<Set<string>>(
		new Set(),
	);
	const importInputRef = useRef<HTMLInputElement>(null);
	const backgroundInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		void Promise.all([
			getTags(),
			getDefaultOpenTags(),
			getBackgroundPreferences(),
		]).then(([nextTags, nextDefaultTags, nextBackground]) => {
			setTags(nextTags);
			setDefaultTags(nextDefaultTags.filter((tag) => nextTags.includes(tag)));
			setBackground(nextBackground);
		});
	}, []);

	const saveBackground = async (next: BackgroundPreferences) => {
		setBackground(next);
		await setBackgroundPreferences(next);
	};

	const handleBackgroundFile = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			toast.error("Choose an image file.");
			return;
		}

		try {
			const image = await resizeImage(file);
			const key = backgroundMode === "dark" ? "darkImage" : "lightImage";
			await saveBackground({ ...background, [key]: image });
			toast.success(`${capitalize(backgroundMode)} background updated.`);
		} catch {
			toast.error("That image could not be processed.");
		}
	};

	const beginDeleteTag = async (tag: string) => {
		const bookmarks = await getBookmarks();
		setDeleteAffectedCount(
			bookmarks.filter((bookmark) => bookmark.tags.includes(tag)).length,
		);
		setDeletingTag(tag);
	};

	const confirmDeleteTag = async () => {
		if (!deletingTag) return;
		setBusy(true);
		try {
			await removeTag(deletingTag);
			const nextTags = tags.filter((tag) => tag !== deletingTag);
			const nextDefaults = defaultTags.filter((tag) => tag !== deletingTag);
			await setDefaultOpenTags(nextDefaults);
			setTags(nextTags);
			setDefaultTags(nextDefaults);
			setDeletingTag(null);
			toast.success(`Deleted “${deletingTag}”.`);
		} finally {
			setBusy(false);
		}
	};

	const saveTagName = async () => {
		if (!editingTag) return;
		const next = tagDraft.trim();
		if (!next || next === editingTag) {
			setEditingTag(null);
			return;
		}

		await renameTag(editingTag, next);
		const nextTags = await getTags();
		const nextDefaults = [
			...new Set(defaultTags.map((tag) => (tag === editingTag ? next : tag))),
		];
		await setDefaultOpenTags(nextDefaults);
		setTags(nextTags);
		setDefaultTags(nextDefaults);
		setEditingTag(null);
		toast.success(`Renamed tag to “${next}”.`);
	};

	const toggleDefaultTag = async (tag: string) => {
		const next = defaultTags.includes(tag)
			? defaultTags.filter((item) => item !== tag)
			: [...defaultTags, tag];
		setDefaultTags(next);
		await setDefaultOpenTags(next);
	};

	const handleImportFile = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		try {
			const parsed = parseBookmarks(JSON.parse(await file.text()));
			const ids = new Set((await getBookmarks()).map(({ id }) => id));
			setImportBookmarksList(parsed);
			setExistingIds(ids);
			setSelectedImportIds(
				new Set(parsed.filter(({ id }) => !ids.has(id)).map(({ id }) => id)),
			);
			setImportOpen(true);
		} catch {
			toast.error("Invalid Moodmark JSON file.");
		}
	};

	const availableImports = useMemo(
		() => importBookmarksList.filter(({ id }) => !existingIds.has(id)),
		[existingIds, importBookmarksList],
	);

	const runImport = async () => {
		setBusy(true);
		try {
			const result = await importBookmarks(
				importBookmarksList,
				selectedImportIds,
			);
			setImportOpen(false);
			toast.success(
				`${result.imported} moodmark${result.imported === 1 ? "" : "s"} imported.`,
			);
		} catch {
			toast.error("Moodmarks could not be imported.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<main className="grid w-full items-start gap-8 xl:grid-cols-[17rem_minmax(0,1fr)] xl:gap-12">
			<header className="flex flex-col gap-8 xl:sticky xl:top-5">
				<div className="flex flex-col gap-3">
					<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						Moodmark
					</p>
					<h1 className="font-instrument text-6xl leading-[0.85] italic sm:text-7xl">
						Settings<span className="font-extrabold text-primary">.</span>
					</h1>
					<p className="max-w-64 text-sm leading-relaxed text-muted-foreground">
						Tune the atmosphere, decide what appears first, and keep your
						collection portable.
					</p>
				</div>
				<div className="hidden flex-col gap-3 border-l border-border pl-4 text-xs text-muted-foreground xl:flex">
					<span>Backdrop</span>
					<span>Tags</span>
					<span>Opening view</span>
					<span>Library</span>
				</div>
			</header>

			<div className="overflow-hidden rounded-[1.75rem] border border-border bg-background/35 shadow-2xl shadow-black/5 backdrop-blur-xl">
				<SettingsSection
					eyebrow="Appearance"
					title="Your backdrop"
					description="Use a different image for each theme and tune how it sits behind the board."
					className="bg-card/20"
				>
					<div className="relative overflow-hidden rounded-2xl border border-foreground/10 bg-secondary shadow-inner">
						<button
							type="button"
							className="group relative aspect-[16/8] w-full overflow-hidden text-left sm:aspect-[16/7]"
							onClick={() => backgroundInputRef.current?.click()}
						>
							{(
								backgroundMode === "dark"
									? background.darkImage
									: background.lightImage
							) ? (
								<img
									src={
										backgroundMode === "dark"
											? background.darkImage
											: background.lightImage
									}
									alt=""
									className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none"
								/>
							) : (
								<span className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
									<ImagePlus className="size-7" />
									<span className="text-xs font-medium">
										Choose a {backgroundMode} background
									</span>
								</span>
							)}
							<span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-black/65 to-transparent p-4 pt-14 text-white">
								<span>
									<span className="block font-instrument text-2xl italic">
										{capitalize(backgroundMode)} board
									</span>
									<span className="block text-[11px] text-white/65">
										Live backdrop preview
									</span>
								</span>
								<span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[11px] font-medium backdrop-blur-md">
									Replace image
								</span>
							</span>
						</button>
						<div className="absolute top-3 left-3 flex rounded-full border border-white/15 bg-black/30 p-1 text-white backdrop-blur-md">
							<PreviewModeButton
								active={backgroundMode === "light"}
								label="Light background"
								onClick={() => setBackgroundMode("light")}
							>
								<Sun />
							</PreviewModeButton>
							<PreviewModeButton
								active={backgroundMode === "dark"}
								label="Dark background"
								onClick={() => setBackgroundMode("dark")}
							>
								<Moon />
							</PreviewModeButton>
						</div>
					</div>
					<input
						ref={backgroundInputRef}
						type="file"
						accept="image/*"
						className="hidden"
						onChange={handleBackgroundFile}
					/>
					<div className="grid gap-5 rounded-xl bg-secondary/45 p-4 sm:grid-cols-3">
						<label className="flex flex-col gap-2 text-xs font-medium">
							Position
							<select
								value={background.position}
								onChange={(event) =>
									void saveBackground({
										...background,
										position: event.target.value as BackgroundPosition,
									})
								}
								className="h-8 rounded-md bg-secondary px-2 outline-none"
							>
								<option value="top">Top</option>
								<option value="center">Center</option>
								<option value="bottom">Bottom</option>
							</select>
						</label>
						<RangeControl
							label="Blur"
							value={background.blur}
							max={24}
							suffix="px"
							onChange={(blur) => void saveBackground({ ...background, blur })}
						/>
						<RangeControl
							label="Dim"
							value={background.dim}
							max={70}
							suffix="%"
							onChange={(dim) => void saveBackground({ ...background, dim })}
						/>
					</div>
					<div className="flex items-center justify-between border-t border-border pt-5">
						<div>
							<p className="text-sm font-medium">Color theme</p>
							<p className="text-xs text-muted-foreground">
								Currently {dark ? "dark" : "light"}
							</p>
						</div>
						<Button variant="outline" size="sm" onClick={toggle}>
							{dark ? (
								<Sun data-icon="inline-start" />
							) : (
								<Moon data-icon="inline-start" />
							)}
							Use {dark ? "light" : "dark"}
						</Button>
					</div>
					<Button
						variant="ghost"
						size="sm"
						className="self-start"
						onClick={() =>
							void resetBackgroundPreferences().then(() => {
								setBackground(DEFAULT_BACKGROUND);
								toast.success("Default backgrounds restored.");
							})
						}
					>
						<RotateCcw data-icon="inline-start" />
						Restore default backgrounds
					</Button>
				</SettingsSection>

				<SettingsSection
					eyebrow="Tags"
					title="Organize the library"
					description="Rename tags in place or remove them from every moodmark."
				>
					<div className="flex max-h-80 flex-col overflow-y-auto rounded-xl border border-border bg-background/30">
						{tags.map((tag) => (
							<div
								key={tag}
								className="flex min-h-11 items-center gap-2 border-b border-border px-3 last:border-b-0"
							>
								{editingTag === tag ? (
									<>
										<Input
											value={tagDraft}
											autoFocus
											onChange={(event) => setTagDraft(event.target.value)}
											onKeyDown={(event) => {
												if (event.key === "Enter") void saveTagName();
												if (event.key === "Escape") setEditingTag(null);
											}}
										/>
										<Button
											size="icon-sm"
											variant="ghost"
											aria-label="Save tag name"
											onClick={() => void saveTagName()}
										>
											<Check />
										</Button>
										<Button
											size="icon-sm"
											variant="ghost"
											aria-label="Cancel editing"
											onClick={() => setEditingTag(null)}
										>
											<X />
										</Button>
									</>
								) : (
									<>
										<span className="min-w-0 flex-1 truncate text-sm">
											{tag}
										</span>
										<Button
											size="icon-sm"
											variant="ghost"
											aria-label={`Rename ${tag}`}
											onClick={() => {
												setEditingTag(tag);
												setTagDraft(tag);
											}}
										>
											<Pencil />
										</Button>
										<Button
											size="icon-sm"
											variant="ghost"
											aria-label={`Delete ${tag}`}
											onClick={() => void beginDeleteTag(tag)}
										>
											<Trash2 />
										</Button>
									</>
								)}
							</div>
						))}
					</div>
				</SettingsSection>

				<SettingsSection
					eyebrow="Opening view"
					title="Default tag filter"
					description="Selected tags filter the board on a fresh Moodmark load. Leave all unselected to show everything."
				>
					<div className="flex flex-wrap gap-2">
						{tags.map((tag) => (
							<label
								key={tag}
								className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-2 text-xs font-medium"
							>
								<Checkbox
									checked={defaultTags.includes(tag)}
									onCheckedChange={() => void toggleDefaultTag(tag)}
								/>
								{tag}
							</label>
						))}
					</div>
					<p className="text-xs text-muted-foreground">
						{defaultTags.length === 0
							? "All moodmarks will be shown."
							: `${defaultTags.length} tag${defaultTags.length === 1 ? "" : "s"} will be applied.`}
					</p>
				</SettingsSection>

				<SettingsSection
					eyebrow="Library"
					title="Move your data"
					description="Import selected moodmarks or download the complete library as JSON."
				>
					<div className="grid gap-3 sm:grid-cols-2">
						<ActionCard
							icon={<Upload />}
							title="Import moodmarks"
							description="Review every site before adding it."
							action={
								<Button
									size="sm"
									variant="outline"
									onClick={() => importInputRef.current?.click()}
								>
									Choose file
								</Button>
							}
						/>
						<ActionCard
							icon={<Download />}
							title="Export moodmarks"
							description="Download everything in one file."
							action={
								<Button
									size="sm"
									variant="outline"
									onClick={() =>
										void getBookmarks().then((bookmarks) => {
											downloadBookmarksJson(bookmarks);
											toast.success(`Exported ${bookmarks.length} moodmarks.`);
										})
									}
								>
									Export all
								</Button>
							}
						/>
					</div>
					<input
						ref={importInputRef}
						type="file"
						accept="application/json"
						className="hidden"
						onChange={handleImportFile}
					/>
				</SettingsSection>

				<SettingsSection
					eyebrow="Danger zone"
					title="Start over"
					description="These actions cannot be undone. Export first if you need a backup."
					className="border-b-0"
				>
					<div className="grid gap-3 sm:grid-cols-2">
						<ResetRow
							title="Reset moodmarks"
							description="Delete every saved moodmark and keep your tags."
							armed={pendingReset === "bookmarks"}
							busy={busy}
							onArm={() => setPendingReset("bookmarks")}
							onCancel={() => setPendingReset(null)}
							onConfirm={() =>
								void runReset(
									async () => {
										await resetBookmarks();
										toast.success("All moodmarks deleted.");
									},
									setBusy,
									setPendingReset,
								)
							}
						/>
						<ResetRow
							title="Reset tags"
							description="Restore defaults and strip custom tags from moodmarks."
							armed={pendingReset === "tags"}
							busy={busy}
							onArm={() => setPendingReset("tags")}
							onCancel={() => setPendingReset(null)}
							onConfirm={() =>
								void runReset(
									async () => {
										await resetTagsToDefault();
										const nextTags = await getTags();
										setTags(nextTags);
										const nextDefaults = defaultTags.filter((tag) =>
											nextTags.includes(tag),
										);
										setDefaultTags(nextDefaults);
										await setDefaultOpenTags(nextDefaults);
										toast.success("Tags reset to defaults.");
									},
									setBusy,
									setPendingReset,
								)
							}
						/>
					</div>
				</SettingsSection>
			</div>

			<Dialog
				open={deletingTag !== null}
				onOpenChange={(open) => !open && setDeletingTag(null)}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete “{deletingTag}”?</DialogTitle>
						<DialogDescription>
							This removes the tag from {deleteAffectedCount} moodmark
							{deleteAffectedCount === 1 ? "" : "s"}. This cannot be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="ghost" onClick={() => setDeletingTag(null)}>
							Cancel
						</Button>
						<Button
							variant="destructive"
							disabled={busy}
							onClick={() => void confirmDeleteTag()}
						>
							Delete tag
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<Dialog open={importOpen} onOpenChange={setImportOpen}>
				<DialogContent className="max-h-[80svh] sm:max-w-2xl">
					<DialogHeader>
						<DialogTitle>Choose moodmarks to import</DialogTitle>
						<DialogDescription>
							{availableImports.length} new and{" "}
							{importBookmarksList.length - availableImports.length} already in
							your library.
						</DialogDescription>
					</DialogHeader>
					<div className="flex items-center gap-2">
						<Button
							size="sm"
							variant="outline"
							onClick={() =>
								setSelectedImportIds(
									new Set(availableImports.map(({ id }) => id)),
								)
							}
						>
							Select all
						</Button>
						<Button
							size="sm"
							variant="ghost"
							onClick={() => setSelectedImportIds(new Set())}
						>
							Clear
						</Button>
						<span className="ml-auto text-xs text-muted-foreground">
							{selectedImportIds.size} selected
						</span>
					</div>
					<ScrollArea className="h-[min(50svh,420px)] rounded-xl border border-border">
						<div className="flex flex-col">
							{importBookmarksList.map((bookmark) => {
								const duplicate = existingIds.has(bookmark.id);
								const selected = selectedImportIds.has(bookmark.id);
								return (
									<label
										key={bookmark.id}
										className={cn(
											"flex items-start gap-3 border-b border-border p-3 last:border-b-0",
											duplicate
												? "cursor-not-allowed opacity-45"
												: "cursor-pointer hover:bg-secondary/40",
										)}
									>
										<Checkbox
											checked={selected}
											disabled={duplicate}
											onCheckedChange={(checked) => {
												setSelectedImportIds((current) => {
													const next = new Set(current);
													if (checked) next.add(bookmark.id);
													else next.delete(bookmark.id);
													return next;
												});
											}}
										/>
										<SiteFavicon
											url={bookmark.url}
											favicon={bookmark.favicon}
										/>
										<span className="min-w-0 flex-1">
											<span className="flex items-center gap-2">
												<span className="truncate text-sm font-medium">
													{bookmark.title || bookmark.url}
												</span>
												{duplicate && (
													<span className="shrink-0 text-[10px] font-medium text-muted-foreground uppercase">
														Already imported
													</span>
												)}
											</span>
											<span className="block truncate text-xs text-muted-foreground">
												{bookmark.url}
											</span>
											{bookmark.tags.length > 0 && (
												<span className="mt-1 block truncate text-[11px] text-muted-foreground">
													{bookmark.tags.join(" · ")}
												</span>
											)}
										</span>
									</label>
								);
							})}
						</div>
					</ScrollArea>
					<DialogFooter>
						<Button variant="ghost" onClick={() => setImportOpen(false)}>
							Cancel
						</Button>
						<Button
							disabled={busy || selectedImportIds.size === 0}
							onClick={() => void runImport()}
						>
							Import {selectedImportIds.size || ""}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</main>
	);
};

export default SettingsPage;

const SettingsSection = ({
	eyebrow,
	title,
	description,
	children,
	className,
}: {
	eyebrow: string;
	title: string;
	description: string;
	children: ReactNode;
	className?: string;
}) => (
	<section
		className={cn(
			"grid gap-6 border-b border-border p-5 sm:p-7 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10",
			className,
		)}
	>
		<div className="lg:pt-1">
			<p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
				{eyebrow}
			</p>
			<h2 className="font-instrument text-3xl leading-tight italic">{title}</h2>
			<p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
				{description}
			</p>
		</div>
		<div className="flex min-w-0 flex-col gap-5">{children}</div>
	</section>
);

const PreviewModeButton = ({
	active,
	label,
	onClick,
	children,
}: {
	active: boolean;
	label: string;
	onClick: () => void;
	children: ReactNode;
}) => (
	<button
		type="button"
		aria-pressed={active}
		onClick={onClick}
		className={cn(
			"flex size-8 items-center justify-center rounded-full transition-colors [&>svg]:size-4",
			active && "bg-white text-black",
		)}
	>
		{children}
		<span className="sr-only">{label}</span>
	</button>
);

const RangeControl = ({
	label,
	value,
	max,
	suffix,
	onChange,
}: {
	label: string;
	value: number;
	max: number;
	suffix: string;
	onChange: (value: number) => void;
}) => (
	<label className="flex flex-col gap-2 text-xs font-medium">
		<span className="flex justify-between">
			{label}
			<span className="text-muted-foreground">
				{value}
				{suffix}
			</span>
		</span>
		<input
			type="range"
			min={0}
			max={max}
			value={value}
			onChange={(event) => onChange(Number(event.target.value))}
			className="h-8 accent-primary"
		/>
	</label>
);

const ActionCard = ({
	icon,
	title,
	description,
	action,
}: {
	icon: ReactNode;
	title: string;
	description: string;
	action: ReactNode;
}) => (
	<div className="flex items-center gap-3 border-t border-border py-4 first:border-t-0 sm:first:border-t">
		<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary">
			{icon}
		</span>
		<span className="min-w-0 flex-1">
			<span className="block text-sm font-medium">{title}</span>
			<span className="block text-xs text-muted-foreground">{description}</span>
		</span>
		{action}
	</div>
);

const ResetRow = ({
	title,
	description,
	armed,
	busy,
	onArm,
	onCancel,
	onConfirm,
}: {
	title: string;
	description: string;
	armed: boolean;
	busy: boolean;
	onArm: () => void;
	onCancel: () => void;
	onConfirm: () => void;
}) => (
	<div className="flex items-center gap-3 border-t border-destructive/25 py-4 first:border-t-0 sm:first:border-t">
		<div className="min-w-0 flex-1">
			<p className="text-sm font-medium">{title}</p>
			<p className="text-xs text-muted-foreground">{description}</p>
		</div>
		{armed ? (
			<div className="flex gap-1">
				<Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
					Cancel
				</Button>
				<Button
					size="sm"
					variant="destructive"
					disabled={busy}
					onClick={onConfirm}
				>
					Confirm
				</Button>
			</div>
		) : (
			<Button size="sm" variant="outline" disabled={busy} onClick={onArm}>
				Reset
			</Button>
		)}
	</div>
);

const runReset = async (
	task: () => Promise<void>,
	setBusy: (busy: boolean) => void,
	setPending: (pending: PendingReset) => void,
) => {
	setBusy(true);
	try {
		await task();
	} finally {
		setBusy(false);
		setPending(null);
	}
};

const resizeImage = (file: File): Promise<string> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		const url = URL.createObjectURL(file);
		image.onload = () => {
			const scale = Math.min(1, 2560 / Math.max(image.width, image.height));
			const canvas = document.createElement("canvas");
			canvas.width = Math.round(image.width * scale);
			canvas.height = Math.round(image.height * scale);
			const context = canvas.getContext("2d");
			if (!context) {
				URL.revokeObjectURL(url);
				reject(new Error("Canvas unavailable"));
				return;
			}
			context.drawImage(image, 0, 0, canvas.width, canvas.height);
			URL.revokeObjectURL(url);
			resolve(canvas.toDataURL("image/jpeg", 0.86));
		};
		image.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error("Invalid image"));
		};
		image.src = url;
	});

const capitalize = (value: string) =>
	value.charAt(0).toUpperCase() + value.slice(1);
