import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { Trash2, X } from "lucide-react";
import { findCanonicalTag, hasTag } from "@/lib/bookmarks/tags";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	Field,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { offerDeleteUndo } from "@/lib/bookmarks/delete-undo";
import {
	getBookmarks,
	removeBookmark,
	updateBookmark,
} from "@/lib/bookmarks/storage";
import type { Bookmark } from "@/types";

type EditBookmarkDrawerProps = {
	bookmark: Bookmark | null;
	allTags: string[];
	onClose: () => void;
};

type BusyAction = "save" | "delete";

export const EditBookmarkDrawer = ({
	bookmark,
	allTags,
	onClose,
}: EditBookmarkDrawerProps) => {
	const visibleBookmarkRef = useRef(bookmark);
	if (bookmark) visibleBookmarkRef.current = bookmark;
	const visibleBookmark = bookmark ?? visibleBookmarkRef.current;

	return (
		<Drawer
			direction="right"
			handleOnly
			shouldScaleBackground={false}
			open={bookmark !== null}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DrawerContent className="text-foreground before:bg-background data-[vaul-drawer-direction=right]:h-full data-[vaul-drawer-direction=right]:sm:max-w-md dark:text-popover-foreground dark:before:bg-popover">
				{visibleBookmark ? (
					<EditBookmarkForm
						key={visibleBookmark.id}
						bookmark={visibleBookmark}
						allTags={allTags}
						onClose={onClose}
					/>
				) : (
					<DrawerHeader>
						<DrawerTitle>Edit bookmark</DrawerTitle>
					</DrawerHeader>
				)}
			</DrawerContent>
		</Drawer>
	);
};

const EditBookmarkForm = ({
	bookmark,
	allTags,
	onClose,
}: {
	bookmark: Bookmark;
	allTags: string[];
	onClose: () => void;
}) => {
	const [title, setTitle] = useState(bookmark.title);
	const [url, setUrl] = useState(bookmark.url);
	const [description, setDescription] = useState(bookmark.description);
	const [tags, setTags] = useState(bookmark.tags);
	const [tagInput, setTagInput] = useState("");
	const [busy, setBusy] = useState<BusyAction | null>(null);
	const availableTags = allTags.filter((tag) => !hasTag(tags, tag));

	const handleAddTag = () => {
		const tag = tagInput.trim();
		if (tag && !hasTag(tags, tag)) {
			// Reuse the existing spelling, e.g. typing "design" picks "Design".
			setTags((current) => [...current, findCanonicalTag(allTags, tag) ?? tag]);
		}
		setTagInput("");
	};

	const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key !== "Enter" && event.key !== ",") return;
		if (!tagInput.trim()) return;
		event.preventDefault();
		handleAddTag();
	};

	const handleSave = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (busy) return;

		setBusy("save");
		try {
			await updateBookmark(bookmark.id, {
				title: title.trim(),
				url: url.trim(),
				description: description.trim(),
				tags: tags.filter(Boolean),
			});
			toast.success("Bookmark updated.");
			onClose();
		} catch (cause) {
			console.error("Could not update this bookmark.", cause);
			toast.error("Could not update this bookmark.");
		} finally {
			setBusy(null);
		}
	};

	const handleDelete = async () => {
		if (busy) return;

		setBusy("delete");
		try {
			const previousOrder = (await getBookmarks()).map((item) => item.id);
			await removeBookmark(bookmark.id);
			offerDeleteUndo({
				bookmarks: [bookmark],
				previousOrder,
				selectedIds: [],
				message: "Bookmark deleted.",
			});
			onClose();
		} catch (cause) {
			console.error("Could not delete this bookmark.", cause);
			toast.error("Could not delete this bookmark.");
		} finally {
			setBusy(null);
		}
	};

	return (
		<form
			className="flex min-h-0 flex-1 flex-col"
			onSubmit={(event) => void handleSave(event)}
		>
			<DrawerHeader className="flex-row items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-1">
					<DrawerTitle>Edit bookmark</DrawerTitle>
					<DrawerDescription className="truncate">
						{bookmark.title || bookmark.url}
					</DrawerDescription>
				</div>
				<DrawerClose asChild>
					<Button type="button" variant="ghost" size="icon" aria-label="Close">
						<X />
					</Button>
				</DrawerClose>
			</DrawerHeader>

			<div className="min-h-0 flex-1 overflow-y-auto px-4" data-vaul-no-drag>
				<FieldGroup>
					<Field>
						<FieldLabel htmlFor="edit-bookmark-title">Title</FieldLabel>
						<Input
							id="edit-bookmark-title"
							value={title}
							onChange={(event) => setTitle(event.target.value)}
							placeholder="Bookmark title"
							required
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor="edit-bookmark-description">
							Description
						</FieldLabel>
						<Textarea
							id="edit-bookmark-description"
							value={description}
							onChange={(event) => setDescription(event.target.value)}
							placeholder="Description (optional)"
							rows={3}
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor="edit-bookmark-url">URL / Link</FieldLabel>
						<Input
							id="edit-bookmark-url"
							type="url"
							value={url}
							onChange={(event) => setUrl(event.target.value)}
							placeholder="https://example.com"
							required
						/>
					</Field>
					<FieldSet>
						<FieldLegend variant="label">Tags</FieldLegend>
						{tags.length > 0 && (
							<div className="flex flex-wrap gap-1">
								{tags.map((tag) => (
									<Badge key={tag}>
										{tag}
										<button
											type="button"
											aria-label={`Remove ${tag} tag`}
											onClick={() =>
												setTags((current) =>
													current.filter((item) => item !== tag),
												)
											}
										>
											<X className="size-3.5" />
										</button>
									</Badge>
								))}
							</div>
						)}
						<InputGroup className="h-8 border-transparent bg-secondary/70 has-[[data-slot=input-group-control]:focus-visible]:border-transparent has-[[data-slot=input-group-control]:focus-visible]:bg-secondary/85 has-[[data-slot=input-group-control]:focus-visible]:ring-0 dark:bg-input/50 dark:has-[[data-slot=input-group-control]:focus-visible]:bg-secondary/70">
							<InputGroupInput
								className="focus-visible:bg-transparent dark:focus-visible:bg-transparent"
								value={tagInput}
								onChange={(event) => setTagInput(event.target.value)}
								onKeyDown={handleTagKeyDown}
								placeholder="Add custom tag"
								aria-label="Add custom tag"
							/>
							<InputGroupAddon align="inline-end">
								<InputGroupButton
									variant="default"
									onClick={handleAddTag}
									disabled={!tagInput.trim()}
								>
									Add
								</InputGroupButton>
							</InputGroupAddon>
						</InputGroup>
						{availableTags.length > 0 && (
							<div className="flex flex-wrap gap-1">
								{availableTags.map((tag) => (
									<Badge key={tag} variant="secondary" asChild>
										<button
											type="button"
											onClick={() => setTags((current) => [...current, tag])}
										>
											+ {tag}
										</button>
									</Badge>
								))}
							</div>
						)}
					</FieldSet>
				</FieldGroup>
			</div>

			<DrawerFooter className="flex-row items-center justify-between">
				<Button
					type="button"
					variant="destructive"
					disabled={busy !== null}
					onClick={() => void handleDelete()}
				>
					{busy === "delete" ? (
						<Spinner data-icon="inline-start" />
					) : (
						<Trash2 data-icon="inline-start" />
					)}
					Delete
				</Button>
				<div className="flex gap-2">
					<DrawerClose asChild>
						<Button type="button" variant="secondary" disabled={busy !== null}>
							Cancel
						</Button>
					</DrawerClose>
					<Button type="submit" disabled={busy !== null}>
						{busy === "save" && <Spinner data-icon="inline-start" />}
						Save
					</Button>
				</div>
			</DrawerFooter>
		</form>
	);
};
