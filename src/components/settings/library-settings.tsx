import {
	useMemo,
	useRef,
	useState,
	type ChangeEvent,
	type DragEvent,
} from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { SiteFavicon } from "@/components/moodmarks/site-favicon";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	downloadBookmarksJson,
	getBookmarks,
	importBookmarks,
	parseBookmarks,
} from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import type { Bookmark } from "@/types";
import { SettingsActionCard } from "@/components/settings/base/settings-action-card";
import { SettingsButton } from "@/components/settings/base/settings-button";
import { SettingsSection } from "./settings-section";

export const LibrarySettings = () => {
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

	const dragDepthRef = useRef(0);
	const [isDragging, setIsDragging] = useState(false);

	const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		await openImportFile(file);
	};

	const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
		if (!hasFiles(event)) return;
		event.preventDefault();
		dragDepthRef.current += 1;
		setIsDragging(true);
	};

	const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
		if (!hasFiles(event)) return;
		event.preventDefault();
		event.dataTransfer.dropEffect = "copy";
	};

	const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
		if (!hasFiles(event)) return;
		event.preventDefault();
		dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
		if (dragDepthRef.current === 0) setIsDragging(false);
	};

	const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
		if (!hasFiles(event)) return;
		event.preventDefault();
		dragDepthRef.current = 0;
		setIsDragging(false);

		const file = event.dataTransfer.files[0];
		if (!file) return;
		await openImportFile(file);
	};

	const openImportFile = async (file: File) => {
		if (!isJsonFile(file)) {
			toast.error("Drop a Moodmark JSON file.");
			return;
		}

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

	const handleExport = () => {
		void getBookmarks().then((bookmarks) => {
			downloadBookmarksJson(bookmarks);
			toast.success(`Exported ${bookmarks.length} moodmarks.`);
		});
	};

	return (
		<>
			<SettingsSection
				title="Move your data"
				description="Library - Import selected moodmarks or download the complete library as JSON."
				note="Imports never overwrite moodmarks you already have"
			>
				<div className="grid gap-3 sm:grid-cols-2">
					<SettingsActionCard
						icon={<Download />}
						title="Import moodmarks"
						description="Review every site before adding it. Or drop a file here."
						aria-label="Import moodmarks. Drop a Moodmark JSON file to import."
						className={cn(
							"transition-shadow",
							isDragging && "ring-2 ring-[#f76f53] ring-inset",
						)}
						onDragEnter={handleDragEnter}
						onDragOver={handleDragOver}
						onDragLeave={handleDragLeave}
						onDrop={(event) => void handleDrop(event)}
						overlay={
							<div
								aria-hidden
								className={cn(
									"pointer-events-none absolute inset-0 flex items-center justify-center rounded-[inherit] bg-[#1a1a1a]/90 opacity-0 transition-opacity",
									isDragging && "opacity-100",
								)}
							>
								<p className="font-instrument text-3xl text-[#d1cfc0] italic">
									Drop it here
									<span className="font-extrabold text-[#f76f53]">.</span>
								</p>
							</div>
						}
					>
						<SettingsButton
							raised
							onClick={() => importInputRef.current?.click()}
						>
							Choose file
						</SettingsButton>
					</SettingsActionCard>
					<SettingsActionCard
						icon={<Upload />}
						title="Export moodmarks"
						description="Download everything in one file."
					>
						<SettingsButton raised onClick={handleExport}>
							Export all
						</SettingsButton>
					</SettingsActionCard>
				</div>
				<input
					ref={importInputRef}
					type="file"
					accept="application/json"
					className="hidden"
					onChange={handleImportFile}
				/>
			</SettingsSection>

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
		</>
	);
};

const hasFiles = (event: DragEvent) =>
	Array.from(event.dataTransfer.types).includes("Files");

const isJsonFile = (file: File) =>
	file.type === "application/json" || /\.json$/i.test(file.name);
