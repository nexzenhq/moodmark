import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	getBookmarks,
	getTags,
	removeTag,
	renameTag,
} from "@/lib/bookmarks/storage";
import { hasTag, replaceTagName, tagsMatch } from "@/lib/bookmarks/tags";
import { setDefaultOpenTags } from "@/lib/preferences";
import { SettingsSection } from "./settings-section";

type TagListSettingsProps = {
	tags: string[];
	defaultTags: string[];
	onTagsChange: (tags: string[]) => void;
	onDefaultTagsChange: (tags: string[]) => void;
};

export const TagListSettings = ({
	tags,
	defaultTags,
	onTagsChange,
	onDefaultTagsChange,
}: TagListSettingsProps) => {
	const [editingTag, setEditingTag] = useState<string | null>(null);
	const [tagDraft, setTagDraft] = useState("");
	const [deletingTag, setDeletingTag] = useState<string | null>(null);
	const [deleteAffectedCount, setDeleteAffectedCount] = useState(0);
	const [busy, setBusy] = useState(false);

	const beginDeleteTag = async (tag: string) => {
		const bookmarks = await getBookmarks();
		setDeleteAffectedCount(
			bookmarks.filter((bookmark) => hasTag(bookmark.tags, tag)).length,
		);
		setDeletingTag(tag);
	};

	const confirmDeleteTag = async () => {
		if (!deletingTag) return;
		setBusy(true);
		try {
			await removeTag(deletingTag);
			const nextTags = tags.filter((tag) => !tagsMatch(tag, deletingTag));
			const nextDefaults = defaultTags.filter(
				(tag) => !tagsMatch(tag, deletingTag),
			);
			await setDefaultOpenTags(nextDefaults);
			onTagsChange(nextTags);
			onDefaultTagsChange(nextDefaults);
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
		const nextDefaults = replaceTagName(defaultTags, editingTag, next);
		await setDefaultOpenTags(nextDefaults);
		onTagsChange(nextTags);
		onDefaultTagsChange(nextDefaults);
		setEditingTag(null);
		toast.success(`Renamed tag to “${next}”.`);
	};

	return (
		<>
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
									<span className="min-w-0 flex-1 truncate text-sm">{tag}</span>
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
		</>
	);
};
