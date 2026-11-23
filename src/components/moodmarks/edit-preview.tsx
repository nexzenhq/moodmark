import { useCallback, useState } from "react";
import { useStore } from "@nanostores/react";
import { cn } from "@/lib/utils";
import {
	$editPreviewViewport,
	getPreviewDimensions,
	type PreviewDimensions,
} from "@/stores/edit-preview";
import { BoardCardSummary, BoardCardTagList } from "./card";
import { PreviewSizeControls } from "./preview-size-controls";
import { SiteLoading } from "./site-loading";

/** Sites render at least this wide, then shrink to fit, so narrow windows still show the desktop layout. */
const MIN_SITE_WIDTH = 1280;
/** The frame's border width, in px. */
const FRAME_BORDER = 2;

type FrameSize = PreviewDimensions;

type FrameLayout = {
	/** The frame's inner size on screen. */
	box: FrameSize;
	/** The size the site is laid out at, before scaling. */
	site: FrameSize;
	scale: number;
};

/**
 * Desktop fills the space, laid out at MIN_SITE_WIDTH or wider. A device
 * size keeps its own dimensions and only scales down to fit.
 */
const getFrameLayout = (
	space: FrameSize,
	dimensions: PreviewDimensions | null,
): FrameLayout => {
	const width = Math.max(0, space.width - FRAME_BORDER * 2);
	const height = Math.max(0, space.height - FRAME_BORDER * 2);

	if (!dimensions) {
		const scale = Math.min(1, width / MIN_SITE_WIDTH);
		return {
			box: { width, height },
			site: { width: width / scale, height: height / scale },
			scale,
		};
	}

	const scale = Math.min(
		1,
		width / dimensions.width,
		height / dimensions.height,
	);
	return {
		box: {
			width: dimensions.width * scale,
			height: dimensions.height * scale,
		},
		site: dimensions,
		scale,
	};
};

type EditPreviewProps = {
	title: string;
	/** The URL as typed, for the link. */
	url: string;
	/** The last settled, valid URL: the site shown in the frame. */
	siteUrl: string;
	favicon?: string;
	tags: string[];
};

/**
 * Only its visible parts take clicks: empty space passes through to the
 * overlay, so clicking it closes the drawer.
 *
 * Live preview of the moodmark being edited, shown left of the edit form.
 * It renders inside the drawer content, so it slides up with the form and
 * using it never counts as a click outside.
 *
 * It has no panel of its own and sits straight on the near-black overlay, so
 * it always uses the dark theme.
 *
 * Shown only when it gets at least 400px: the sheet must fit the 28rem form,
 * the 1rem gap and the preview (448px + 16px + 400px = 864px).
 */
export const EditPreview = ({
	title,
	url,
	siteUrl,
	favicon,
	tags,
}: EditPreviewProps) => (
	<section
		aria-label="Moodmark preview"
		className="dark pointer-events-none hidden min-w-0 flex-1 flex-col gap-3 overflow-hidden text-foreground @min-[864px]:flex"
	>
		<PreviewFrame title={title} url={siteUrl} />
		<div className="flex shrink-0 items-center gap-4 px-1">
			<div className="flex min-w-0 flex-1 flex-col gap-2">
				<div className="flex min-w-0 items-center gap-2 *:pointer-events-auto">
					<BoardCardSummary title={title} url={url} favicon={favicon} />
				</div>
				{tags.length > 0 && (
					<BoardCardTagList tags={tags} className="*:pointer-events-auto" />
				)}
			</div>
			<div className="pointer-events-auto">
				<PreviewSizeControls />
			</div>
		</div>
	</section>
);

/**
 * Fills the space it is given. Desktop lays the site out at the frame's
 * width, or at MIN_SITE_WIDTH scaled down when the frame is narrower. Other
 * sizes lay it out at their own dimensions, scaled down to fit, centered.
 */
const PreviewFrame = ({ title, url }: { title: string; url: string }) => {
	const viewport = useStore($editPreviewViewport);
	const [space, setSpace] = useState<FrameSize | null>(null);
	// Each URL gets a new iframe, so a stale value means the current one is
	// loading. Hiding the preview removes the iframe, so it resets this too.
	const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
	const isLoaded = loadedUrl === url;

	const setStageRef = useCallback((stage: HTMLDivElement | null) => {
		if (!stage) return;
		const observer = new ResizeObserver(() => {
			const { clientWidth: width, clientHeight: height } = stage;
			setSpace({ width, height });
			if (width === 0) setLoadedUrl(null);
		});
		observer.observe(stage);
		return () => observer.disconnect();
	}, []);

	// A hidden preview measures 0 wide: load nothing until it is shown.
	const isShown = space !== null && space.width > 0;
	const layout = isShown
		? getFrameLayout(space, getPreviewDimensions(viewport))
		: null;

	return (
		<div
			ref={setStageRef}
			className="relative flex min-h-0 flex-1 items-center justify-center"
		>
			<div
				aria-busy={!isLoaded}
				className={cn(
					"pointer-events-auto relative size-full overflow-hidden rounded-md border-2 transition-[width,height,border-color,background-color] duration-300 ease-out",
					// While loading, the whole frame is the plain loading card.
					isLoaded
						? "border-[rgba(74,74,74,0.7)]"
						: "border-transparent bg-muted",
				)}
				style={
					layout
						? {
								width: layout.box.width + FRAME_BORDER * 2,
								height: layout.box.height + FRAME_BORDER * 2,
							}
						: undefined
				}
			>
				{!isLoaded && <SiteLoading className="absolute inset-0" />}
				{layout && (
					// Keyed by URL: a new iframe per site keeps edits out of the
					// tab's history, and a size change never reloads it.
					<iframe
						key={url}
						src={url}
						title={`Preview of ${title || url}`}
						onLoad={() => setLoadedUrl(url)}
						className={cn(
							"absolute top-0 left-0 origin-top-left border-none transition-[opacity,transform] duration-300 ease-out",
							!isLoaded && "opacity-0",
						)}
						style={{
							width: layout.site.width,
							height: layout.site.height,
							transform: `scale(${layout.scale})`,
						}}
					/>
				)}
			</div>
		</div>
	);
};
