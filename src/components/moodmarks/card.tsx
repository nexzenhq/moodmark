import { memo, useCallback } from "react";
import { Heart, PencilLine, SquareArrowOutUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { observePreview } from "@/lib/bookmarks/preview-loader";
import { updateBookmark } from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import { setBoardSelectedId, type BoardLayout } from "@/stores/board";
import type { Bookmark } from "@/types";
import { Checkbox as MoodmarkCheckbox } from "./moodmark-checkbox";
import { SiteFavicon } from "./site-favicon";

type BoardCardProps = {
	bookmark: Bookmark;
	visible: boolean;
	selected: boolean;
	selectOpen: boolean;
	layout: BoardLayout;
	onEdit: (bookmark: Bookmark) => void;
};

/**
 * Memoized and store-free: the grid passes each card only its own state, so
 * typing in search or ticking one checkbox re-renders just the cards whose
 * props changed.
 */
export const BoardCard = memo(function BoardCard({
	bookmark,
	visible,
	selected,
	selectOpen,
	layout,
	onEdit,
}: BoardCardProps) {
	return (
		<div
			className={cn("bookmark h-fit", !visible && "hidden")}
			hidden={!visible}
		>
			{selectOpen && (
				<MoodmarkCheckbox
					checked={selected}
					onCheckedChange={(checked) =>
						setBoardSelectedId(bookmark.id, checked)
					}
					wrapperClassName="absolute top-0 -left-2 z-40"
					aria-label={`Select ${bookmark.title || bookmark.url}`}
				/>
			)}
			<BoardCardPreview bookmark={bookmark} />

			<div
				className={cn(
					"moodmark-bookmark-content mt-1 flex flex-col gap-3 px-3",
					layout === "moodmark-cs-fullscreen" && "mt-3",
				)}
			>
				<div className="flex w-full flex-wrap items-center justify-between gap-4">
					<div
						className={cn(
							"flex min-w-0 flex-col",
							layout === "moodmark-cs-mobile" ? "max-w-81.25" : "max-w-100",
						)}
					>
						<p className="flex min-w-0 items-center gap-1.5 text-base font-semibold text-foreground">
							<SiteFavicon url={bookmark.url} favicon={bookmark.favicon} />
							<span className="truncate">{bookmark.title || bookmark.url}</span>
						</p>
						<a
							href={bookmark.url}
							target="_blank"
							rel="noopener noreferrer"
							className="truncate text-sm text-foreground/65 hover:underline"
						>
							{bookmark.url}
						</a>
					</div>
					<div className="flex flex-wrap gap-0.5">
						<Button
							title="Edit bookmark"
							variant="secondary"
							className="size-8"
							onClick={() => onEdit(bookmark)}
						>
							<PencilLine />
						</Button>
						<Button asChild variant="secondary" className="size-8">
							<a
								href={bookmark.url}
								target="_blank"
								rel="noopener noreferrer"
								title="Go to website"
							>
								<SquareArrowOutUpRight />
							</a>
						</Button>
						<Button
							title="Add to favourites"
							variant="secondary"
							className={cn(
								"size-8",
								bookmark.favourite &&
									"bg-primary text-primary-foreground hover:bg-primary/85 dark:bg-primary/25 dark:text-primary dark:hover:bg-primary/35",
							)}
							onClick={() =>
								void updateBookmark(bookmark.id, {
									favourite: !bookmark.favourite,
								})
							}
						>
							<Heart
								className={cn(bookmark.favourite && "fill-current")}
								strokeWidth={2}
							/>
						</Button>
					</div>
				</div>

				{bookmark.tags.length > 0 && (
					<>
						<div className="h-px w-full bg-primary dark:bg-primary/25" />
						<div className="mb-2 flex flex-wrap gap-1">
							{bookmark.tags.map((tag) => (
								<Badge key={tag} className="text-[11px]">
									{tag}
								</Badge>
							))}
						</div>
					</>
				)}
			</div>
		</div>
	);
});

/**
 * Iframe only. Memoized on id+url so search/layout re-renders never reload
 * the embedded page. `src` is set by the preview loader, not by React, so the
 * site only starts loading once the card is near the viewport.
 */
const BoardCardPreview = memo(
	function BoardCardPreview({ bookmark }: { bookmark: Bookmark }) {
		const { url } = bookmark;
		const setIframeRef = useCallback(
			(iframe: HTMLIFrameElement | null) => {
				if (!iframe) return;
				return observePreview(iframe, url);
			},
			[url],
		);

		return (
			<div className="bookmark-iframe-frame">
				<iframe
					ref={setIframeRef}
					className="bookmark-iframe relative border-none select-none"
					title={bookmark.title || url}
					tabIndex={-1}
				/>
			</div>
		);
	},
	(prev, next) =>
		prev.bookmark.id === next.bookmark.id &&
		prev.bookmark.url === next.bookmark.url &&
		prev.bookmark.title === next.bookmark.title,
);
