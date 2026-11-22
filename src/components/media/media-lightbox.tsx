import type { KeyboardEvent } from "react";
import {
	ChevronLeft,
	ChevronRight,
	Heart,
	SquareArrowOutUpRight,
	Trash2,
} from "lucide-react";
import {
	BoardCardTagList,
	favouriteButtonClass,
} from "@/components/moodmarks/card";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { deleteMediaWithUndo } from "@/lib/media/delete-undo";
import { updateMediaItem } from "@/lib/media/storage";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types";
import { hostOf, mediaLabel } from "./filters";
import { mediaOpenUrl } from "./media-card";
import { MediaPreview } from "./media-preview";

/**
 * Previous and Next at either end look disabled but stay focusable: a
 * disabled button drops focus out of the lightbox, and the arrow keys with it.
 */
const EDGE_BUTTON_CLASS =
	"size-8 aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-secondary";

type MediaLightboxProps = {
	/** The items the board is showing, in order; arrows move through them. */
	items: MediaItem[];
	openId: string | null;
	onOpenChange: (id: string | null) => void;
};

export const MediaLightbox = ({
	items,
	openId,
	onOpenChange,
}: MediaLightboxProps) => {
	const index = items.findIndex((item) => item.id === openId);
	const item = items[index];
	const previous = items[index - 1];
	const next = items[index + 1];

	const handleKeyDown = (event: KeyboardEvent) => {
		if (event.key === "ArrowLeft" && previous) onOpenChange(previous.id);
		if (event.key === "ArrowRight" && next) onOpenChange(next.id);
	};

	const handleDelete = () => {
		if (!item) return;
		// Stay in the lightbox on the next item, if there is one.
		onOpenChange(next?.id ?? previous?.id ?? null);
		void deleteMediaWithUndo([item.id]);
	};

	return (
		<Dialog
			open={Boolean(item)}
			onOpenChange={(open) => {
				if (!open) onOpenChange(null);
			}}
		>
			<DialogContent
				onKeyDown={handleKeyDown}
				className="flex max-h-[94svh] w-auto max-w-[min(94vw,1600px)] flex-col gap-3 bg-transparent p-0 ring-0 sm:max-w-[min(94vw,1600px)]"
			>
				{item && (
					<>
						<div className="flex min-h-0 items-center justify-center overflow-hidden rounded-xl">
							<MediaPreview
								key={item.id}
								item={item}
								variant="lightbox"
								className="max-h-[80svh] w-auto max-w-full object-contain"
							/>
						</div>
						<div className="flex items-center justify-between gap-4 rounded-xl bg-dialog p-3 text-dialog-foreground">
							<div className="min-w-0">
								<DialogTitle className="truncate text-base font-semibold">
									{mediaLabel(item)}
								</DialogTitle>
								<DialogDescription className="truncate text-sm">
									{hostOf(item.pageUrl) || hostOf(item.url) || "Saved locally"}
									{item.width && item.height
										? ` · ${item.width}×${item.height}`
										: ""}
								</DialogDescription>
								{item.tags.length > 0 && (
									<BoardCardTagList tags={item.tags} className="mt-2" />
								)}
							</div>
							<div className="flex shrink-0 gap-0.5">
								<Button
									variant="secondary"
									className={EDGE_BUTTON_CLASS}
									aria-disabled={!previous}
									aria-label="Previous"
									onClick={() => previous && onOpenChange(previous.id)}
								>
									<ChevronLeft />
								</Button>
								<Button
									variant="secondary"
									className={EDGE_BUTTON_CLASS}
									aria-disabled={!next}
									aria-label="Next"
									onClick={() => next && onOpenChange(next.id)}
								>
									<ChevronRight />
								</Button>
								{mediaOpenUrl(item) && (
									<Button asChild variant="secondary" className="size-8">
										<a
											href={mediaOpenUrl(item)}
											target="_blank"
											rel="noopener noreferrer"
											title={item.pageUrl ? "Go to page" : "Open file"}
										>
											<SquareArrowOutUpRight />
										</a>
									</Button>
								)}
								<Button
									variant="secondary"
									aria-pressed={item.favourite}
									title={
										item.favourite
											? "Remove from favourites"
											: "Add to favourites"
									}
									className={favouriteButtonClass(item.favourite)}
									onClick={() =>
										void updateMediaItem(item.id, {
											favourite: !item.favourite,
										})
									}
								>
									<Heart className={cn(item.favourite && "fill-current")} />
								</Button>
								<Button
									variant="secondary"
									className="size-8"
									title="Delete"
									onClick={handleDelete}
								>
									<Trash2 />
								</Button>
							</div>
						</div>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
};
