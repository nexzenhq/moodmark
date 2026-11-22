import { useState, type Dispatch, type SetStateAction } from "react";
import { Heart, Plus } from "lucide-react";
import { InteractivePill } from "@/components/interactive-pill";
import { badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addTag, removeTag, renameTag } from "@/lib/bookmarks/storage";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	findCanonicalTag,
	hasTag,
	replaceTagName,
	tagsMatch,
	toggleTag,
} from "@/lib/bookmarks/tags";
import { cn } from "@/lib/utils";

type TagPickerProps = {
	allTags: string[];
	/** Re-reads the tag vocabulary after a change and returns it. */
	refreshTags: () => Promise<string[]>;
	selectedTags: string[];
	onSelectedTagsChange: Dispatch<SetStateAction<string[]>>;
	favourite: boolean;
	onFavouriteChange: (favourite: boolean) => void;
	/** Hide the favourite toggle until the saved state is known. */
	showFavourite?: boolean;
	onError: (message: string, cause: unknown) => void;
};

/**
 * Favourite toggle, the tag vocabulary as pills (right-click to rename or
 * delete), and a field to add a tag. Shared by the popup and save window.
 */
export const TagPicker = ({
	allTags,
	refreshTags,
	selectedTags,
	onSelectedTagsChange,
	favourite,
	onFavouriteChange,
	showFavourite = true,
	onError,
}: TagPickerProps) => {
	const [customTag, setCustomTag] = useState("");
	const [editingTag, setEditingTag] = useState<string | null>(null);

	const handleTagToggle = (tag: string) => {
		onSelectedTagsChange((tags) => toggleTag(tags, tag));
	};

	const handleDeleteTag = async (tag: string) => {
		try {
			await removeTag(tag);
			await refreshTags();
			onSelectedTagsChange((tags) => tags.filter((t) => !tagsMatch(t, tag)));
			if (editingTag === tag) setEditingTag(null);
		} catch (cause) {
			onError(`Could not delete the "${tag}" tag.`, cause);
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
			onSelectedTagsChange((tags) =>
				hasTag(tags, from) ? replaceTagName(tags, from, next) : tags,
			);
			setEditingTag(null);
		} catch (cause) {
			onError(`Could not rename the "${from}" tag.`, cause);
		}
	};

	const handleAddTag = async () => {
		const tag = customTag.trim();
		if (!tag) return;
		try {
			await addTag(tag);
			const vocabulary = await refreshTags();
			const canonical = findCanonicalTag(vocabulary, tag) ?? tag;
			onSelectedTagsChange((tags) =>
				hasTag(tags, canonical) ? tags : [...tags, canonical],
			);
			setCustomTag("");
		} catch (cause) {
			onError(`Could not add the "${tag}" tag.`, cause);
		}
	};

	return (
		<>
			<ScrollArea className="mb-2 w-full shrink-0 **:data-[slot=scroll-area-viewport]:max-h-34 **:data-[slot=scroll-area-viewport]:scroll-fade **:data-[slot=scroll-area-viewport]:[--scroll-fade-reveal:--spacing(6)]">
				<div className="flex flex-wrap gap-1 pr-3">
					{showFavourite ? (
						<button
							type="button"
							onClick={() => onFavouriteChange(!favourite)}
							aria-pressed={favourite}
							title={favourite ? "Remove from favourites" : "Mark as favourite"}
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
			</ScrollArea>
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
					title="Add new tag"
				>
					<Plus />
				</Button>
			</div>
		</>
	);
};
