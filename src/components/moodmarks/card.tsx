import {
	memo,
	useCallback,
	useRef,
	useState,
	type SyntheticEvent,
} from "react";
import { Heart, PencilLine, SquareArrowOutUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useOnDemandSite } from "@/hooks/use-on-demand-site";
import { useSiteShot } from "@/hooks/use-site-shot";
import {
	observePreview,
	retryPreview,
	type PreviewStatus,
} from "@/lib/bookmarks/preview-loader";
import { trackLiveSite } from "@/lib/bookmarks/site-shot-capture";
import { getSiteShotSrc } from "@/lib/bookmarks/site-shots";
import { updateBookmark } from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import { setBoardSelectedId, type BoardLayout } from "@/stores/board";
import type { Bookmark } from "@/types";
import { Checkbox as MoodmarkCheckbox } from "./moodmark-checkbox";
import { SiteFavicon } from "./site-favicon";
import { SiteHoverHint, SiteLoading } from "./site-loading";

type BoardCardProps = {
	bookmark: Bookmark;
	visible: boolean;
	selected: boolean;
	selectOpen: boolean;
	layout: BoardLayout;
	/** Live sites in every card, or screenshots that load the site on hover. */
	live: boolean;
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
	live,
	onEdit,
}: BoardCardProps) {
	const onDemand = useOnDemandSite(!live);

	return (
		<div
			ref={onDemand.ref}
			className={cn("bookmark h-fit", !visible && "hidden")}
			hidden={!visible}
			{...onDemand.handlers}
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
			{live ? (
				<BoardCardPreview bookmark={bookmark} />
			) : (
				<BoardCardSnapshot
					url={bookmark.url}
					title={bookmark.title}
					ogImage={bookmark.ogImage}
					layout={layout}
					siteLive={onDemand.live}
				/>
			)}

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
						<BoardCardSummary
							title={bookmark.title}
							url={bookmark.url}
							favicon={bookmark.favicon}
						/>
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

				<BoardCardTags tags={bookmark.tags} />
			</div>
		</div>
	);
});

type BoardCardSummaryProps = {
	title: string;
	url: string;
	favicon?: string;
};

/** Favicon, title and link. Shared with the edit drawer's live preview. */
export const BoardCardSummary = ({
	title,
	url,
	favicon,
}: BoardCardSummaryProps) => (
	<>
		<p className="flex min-w-0 items-center gap-1.5 text-base font-semibold text-foreground">
			<SiteFavicon url={url} favicon={favicon} />
			<span className="truncate">{title || url}</span>
		</p>
		<a
			href={url}
			target="_blank"
			rel="noopener noreferrer"
			className="truncate text-sm text-foreground/65 hover:underline"
		>
			{url}
		</a>
	</>
);

/** Divider and tag badges under the card's title row. */
const BoardCardTags = ({ tags }: { tags: string[] }) => {
	if (tags.length === 0) return null;

	return (
		<>
			<div className="h-px w-full bg-primary dark:bg-primary/25" />
			<BoardCardTagList tags={tags} className="mb-2" />
		</>
	);
};

type BoardCardTagListProps = {
	tags: string[];
	className?: string;
};

/** Tag badges. Shared with the edit drawer's live preview. */
export const BoardCardTagList = ({
	tags,
	className,
}: BoardCardTagListProps) => (
	<div className={cn("flex flex-wrap gap-1", className)}>
		{tags.map((tag) => (
			<Badge key={tag} className="text-[11px]">
				{tag}
			</Badge>
		))}
	</div>
);

/**
 * Iframe and its loading cover. Memoized on id+url so search/layout
 * re-renders never reload the embedded page. `src` is set by the preview
 * loader, not by React, so the site only starts loading once the card is
 * near the viewport.
 *
 * Until the site loads, the frame is the plain loading card, as in the edit
 * preview: the iframe, with its border and shadow, fades in once loaded.
 */
const BoardCardPreview = memo(
	function BoardCardPreview({ bookmark }: { bookmark: Bookmark }) {
		const { url } = bookmark;
		const iframeRef = useRef<HTMLIFrameElement | null>(null);
		const [status, setStatus] = useState<PreviewStatus>("loading");
		const isLoaded = status === "loaded";

		const setIframeRef = useCallback(
			(iframe: HTMLIFrameElement | null) => {
				iframeRef.current = iframe;
				if (!iframe) return;
				// A new URL starts over, even on the same iframe.
				setStatus("loading");
				let untrack: (() => void) | undefined;
				const stopObserving = observePreview(iframe, url, (next) => {
					setStatus(next);
					untrack?.();
					untrack = next === "loaded" ? trackLiveSite(iframe, url) : undefined;
				});
				return () => {
					stopObserving();
					untrack?.();
				};
			},
			[url],
		);

		const handleRetry = useCallback(() => {
			if (iframeRef.current) retryPreview(iframeRef.current);
		}, []);

		return (
			<div className="bookmark-iframe-frame" aria-busy={status === "loading"}>
				<iframe
					ref={setIframeRef}
					className={cn(
						"bookmark-iframe transition-opacity duration-300 select-none",
						!isLoaded && "opacity-0",
					)}
					title={bookmark.title || url}
					tabIndex={-1}
				/>
				<div
					className={cn(
						"bookmark-iframe-cover bg-muted transition-opacity duration-300",
						isLoaded && "pointer-events-none opacity-0",
					)}
				>
					{!isLoaded && (
						<SiteLoading
							failed={status === "error"}
							onRetry={handleRetry}
							className="size-full p-4"
						/>
					)}
				</div>
			</div>
		);
	},
	(prev, next) =>
		prev.bookmark.id === next.bookmark.id &&
		prev.bookmark.url === next.bookmark.url &&
		prev.bookmark.title === next.bookmark.title,
);

type BoardCardSnapshotProps = {
	url: string;
	title: string;
	ogImage: string;
	layout: BoardLayout;
	/** Load the live site over the screenshot (hovered or focused). */
	siteLive: boolean;
};

/**
 * Preview mode: the site's board screenshot for this layout, else its
 * og:image, else a hint to hover (the loading card once it is loading). The live site loads over it on demand
 * and fades in once loaded; unloading just removes it, uncovering the shot.
 */
const BoardCardSnapshot = memo(function BoardCardSnapshot({
	url,
	title,
	ogImage,
	layout,
	siteLive,
}: BoardCardSnapshotProps) {
	const shot = useSiteShot(url, layout);
	const [failedSrc, setFailedSrc] = useState<string>();
	const candidateSrc = shot ? getSiteShotSrc(shot) : ogImage || undefined;
	const imageSrc = candidateSrc === failedSrc ? undefined : candidateSrc;
	// A partial shot keeps its scale: the site's top fills the width, as live.
	const isPartial = shot?.layout === layout && shot.coverage < 1;

	return (
		<div className="bookmark-iframe-frame" data-preview="">
			{imageSrc ? (
				<img
					src={imageSrc}
					alt=""
					decoding="async"
					loading="lazy"
					draggable={false}
					className={cn(
						"bookmark-site-shot object-cover object-top select-none",
						isPartial && "bg-muted object-contain",
					)}
					onError={() => setFailedSrc(imageSrc)}
				/>
			) : (
				<div className="bookmark-iframe-cover bg-muted">
					{siteLive ? (
						<SiteLoading className="size-full p-4" />
					) : (
						<SiteHoverHint className="size-full p-4" />
					)}
				</div>
			)}
			{siteLive && <OnDemandSite url={url} title={title} />}
		</div>
	);
});

/** The live site over a snapshot: hidden until it loads, then faded in. */
const OnDemandSite = ({ url, title }: { url: string; title: string }) => {
	const [isLoaded, setIsLoaded] = useState(false);
	const untrackRef = useRef<() => void>(undefined);

	const setIframeRef = useCallback((iframe: HTMLIFrameElement | null) => {
		if (!iframe) return;
		return () => untrackRef.current?.();
	}, []);

	const handleLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
		setIsLoaded(true);
		untrackRef.current?.();
		untrackRef.current = trackLiveSite(event.currentTarget, url);
	};

	return (
		<iframe
			ref={setIframeRef}
			src={url}
			onLoad={handleLoad}
			className={cn(
				"bookmark-iframe transition-opacity duration-300 select-none",
				!isLoaded && "opacity-0",
			)}
			title={title || url}
			tabIndex={-1}
		/>
	);
};
