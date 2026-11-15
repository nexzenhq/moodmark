import { useMemo, useState } from "react";
import { useStore } from "@nanostores/react";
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
import { importBookmarks } from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import {
	$importDraft,
	$importOpen,
	setImportOpen,
	type ImportDraft,
} from "@/stores/import";

export const ImportDialog = () => {
	const draft = useStore($importDraft);
	if (!draft) return null;
	// Keyed so the selection resets for every newly opened file.
	return <ImportDialogContent key={draftKey(draft)} draft={draft} />;
};

const draftKey = ({ bookmarks }: ImportDraft) =>
	`${bookmarks.length}:${bookmarks[0]?.id}:${bookmarks.at(-1)?.id}`;

const ImportDialogContent = ({ draft }: { draft: ImportDraft }) => {
	const open = useStore($importOpen);
	const { bookmarks, existingIds } = draft;
	const [busy, setBusy] = useState(false);
	const availableImports = useMemo(
		() => bookmarks.filter(({ id }) => !existingIds.has(id)),
		[bookmarks, existingIds],
	);
	const [selectedImportIds, setSelectedImportIds] = useState<Set<string>>(
		() => new Set(availableImports.map(({ id }) => id)),
	);

	const handleImport = async () => {
		setBusy(true);
		try {
			const result = await importBookmarks(bookmarks, selectedImportIds);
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
		<Dialog open={open} onOpenChange={setImportOpen}>
			<DialogContent className="max-h-[80svh] sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Choose moodmarks to import</DialogTitle>
					<DialogDescription>
						{availableImports.length} new and{" "}
						{bookmarks.length - availableImports.length} already in your
						library.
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
						{bookmarks.map((bookmark) => {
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
									<SiteFavicon url={bookmark.url} favicon={bookmark.favicon} />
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
						onClick={() => void handleImport()}
					>
						Import {selectedImportIds.size || ""}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
