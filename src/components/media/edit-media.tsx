import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Trash2, X } from "lucide-react";
import { TagEditor } from "@/components/moodmarks/tag-editor";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { deleteMediaWithUndo } from "@/lib/media/delete-undo";
import { updateMediaItem } from "@/lib/media/storage";
import type { MediaItem } from "@/types";
import { hostOf, mediaLabel } from "./filters";
import { MediaPreview } from "./media-preview";
import { Zoomable } from "./zoomable";

type EditMediaDrawerProps = {
	item: MediaItem | null;
	allTags: string[];
	onClose: () => void;
};

type BusyAction = "save" | "delete";

/** Label, then the page's site when it isn't already the label. */
const describeItem = (item: MediaItem) => {
	const label = mediaLabel(item);
	const host = hostOf(item.pageUrl);
	return host && host !== label ? `${label} · ${host}` : label;
};

/** The Moodmarks edit drawer's layout, for an image or video. */
export const EditMediaDrawer = ({
	item,
	allTags,
	onClose,
}: EditMediaDrawerProps) => {
	// Keeps the last item while the drawer animates closed.
	const visibleItemRef = useRef(item);
	if (item) visibleItemRef.current = item;
	const visibleItem = item ?? visibleItemRef.current;

	return (
		<Drawer
			direction="bottom"
			handleOnly
			shouldScaleBackground={false}
			open={item !== null}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DrawerContent
				overlayClassName="bg-black/90"
				className="pointer-events-none! text-foreground before:hidden data-[vaul-drawer-direction=bottom]:top-0 data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-none dark:text-popover-foreground [&>div:first-child]:hidden"
			>
				{visibleItem ? (
					<EditMediaForm
						key={visibleItem.id}
						item={visibleItem}
						allTags={allTags}
						onClose={onClose}
					/>
				) : (
					<DrawerHeader>
						<DrawerTitle>Edit image</DrawerTitle>
					</DrawerHeader>
				)}
			</DrawerContent>
		</Drawer>
	);
};

const EditMediaForm = ({
	item,
	allTags,
	onClose,
}: {
	item: MediaItem;
	allTags: string[];
	onClose: () => void;
}) => {
	const [title, setTitle] = useState(item.title);
	const [tags, setTags] = useState(item.tags);
	const [busy, setBusy] = useState<BusyAction | null>(null);
	const noun = item.kind === "video" ? "video" : "image";

	const handleSave = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (busy) return;

		setBusy("save");
		try {
			await updateMediaItem(item.id, {
				title: title.trim(),
				tags: tags.filter(Boolean),
			});
			toast.success(`The ${noun} is updated.`);
			onClose();
		} catch (cause) {
			console.error(`Could not update this ${noun}.`, cause);
			toast.error(`Could not update this ${noun}.`);
		} finally {
			setBusy(null);
		}
	};

	const handleDelete = async () => {
		if (busy) return;

		setBusy("delete");
		try {
			await deleteMediaWithUndo([item.id]);
			onClose();
		} catch (cause) {
			console.error(`Could not delete this ${noun}.`, cause);
			toast.error(`Could not delete this ${noun}.`);
		} finally {
			setBusy(null);
		}
	};

	return (
		<form
			className="flex min-h-0 flex-1 gap-4"
			onSubmit={(event) => void handleSave(event)}
		>
			{/* The media on the dark overlay, like the Moodmarks site preview. */}
			<section
				aria-label={`${noun} preview`}
				className="dark hidden min-w-0 flex-1 items-center justify-center p-4 md:flex"
			>
				<div className="flex size-full min-h-0 min-w-0">
					<Zoomable>
						<MediaPreview
							item={item}
							variant="lightbox"
							className="h-[calc(100svh-6rem)] w-auto max-w-full object-contain"
						/>
					</Zoomable>
				</div>
			</section>
			<div className="pointer-events-auto ml-auto flex w-3/4 shrink-0 flex-col rounded-xl border border-border bg-background sm:max-w-md dark:bg-popover">
				<DrawerHeader className="flex-row items-start justify-between gap-3 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
					<div className="flex min-w-0 flex-col gap-1">
						<DrawerTitle>Edit {noun}</DrawerTitle>
						<DrawerDescription className="truncate">
							{describeItem(item)}
						</DrawerDescription>
					</div>
					<DrawerClose asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label="Close"
						>
							<X />
						</Button>
					</DrawerClose>
				</DrawerHeader>

				<div className="min-h-0 flex-1 overflow-y-auto px-4" data-vaul-no-drag>
					<FieldGroup>
						<Field>
							<FieldLabel htmlFor="edit-media-title">Title</FieldLabel>
							<Input
								id="edit-media-title"
								value={title}
								onChange={(event) => setTitle(event.target.value)}
								placeholder="Title (optional)"
							/>
						</Field>
						<TagEditor tags={tags} onTagsChange={setTags} allTags={allTags} />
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
							<Button
								type="button"
								variant="secondary"
								disabled={busy !== null}
							>
								Cancel
							</Button>
						</DrawerClose>
						<Button type="submit" disabled={busy !== null}>
							{busy === "save" && <Spinner data-icon="inline-start" />}
							Save
						</Button>
					</div>
				</DrawerFooter>
			</div>
		</form>
	);
};
