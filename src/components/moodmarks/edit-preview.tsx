import { useCallback, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { BoardCardSummary, BoardCardTagList } from "./card";

/** Sites render at least this wide, then shrink to fit, so narrow windows still show the desktop layout. */
const MIN_SITE_WIDTH = 1280;

type FrameSize = { width: number; height: number };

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
		className="dark pointer-events-auto hidden min-w-0 flex-1 flex-col gap-3 overflow-hidden text-foreground @min-[864px]:flex"
	>
		<PreviewFrame title={title} url={siteUrl} />
		<div className="flex shrink-0 flex-col gap-2 px-1">
			<div className="flex min-w-0 items-center gap-2">
				<BoardCardSummary title={title} url={url} favicon={favicon} />
			</div>
			{tags.length > 0 && <BoardCardTagList tags={tags} />}
		</div>
	</section>
);

/**
 * Fills the space it is given. The site is laid out at the frame's width, or
 * at MIN_SITE_WIDTH and scaled down when the frame is narrower.
 */
const PreviewFrame = ({ title, url }: { title: string; url: string }) => {
	const [size, setSize] = useState<FrameSize | null>(null);
	// Each URL gets a new iframe, so a stale value means the current one is
	// loading. Hiding the preview removes the iframe, so it resets this too.
	const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
	const isLoaded = loadedUrl === url;

	const setFrameRef = useCallback((frame: HTMLDivElement | null) => {
		if (!frame) return;
		const observer = new ResizeObserver(() => {
			const { clientWidth: width, clientHeight: height } = frame;
			setSize({ width, height });
			if (width === 0) setLoadedUrl(null);
		});
		observer.observe(frame);
		return () => observer.disconnect();
	}, []);

	// A hidden preview measures 0 wide: load nothing until it is shown.
	const isShown = size !== null && size.width > 0;
	const scale = isShown ? Math.min(1, size.width / MIN_SITE_WIDTH) : 1;

	return (
		<div
			ref={setFrameRef}
			aria-busy={!isLoaded}
			className={cn(
				"relative min-h-0 flex-1 overflow-hidden rounded-md border-2 transition-colors duration-300",
				// While loading, the whole frame is the plain loading card.
				isLoaded
					? "border-[rgba(74,74,74,0.7)]"
					: "border-transparent bg-muted",
			)}
		>
			{!isLoaded && <LoadingPage />}
			{isShown && (
				// Keyed by URL: a new iframe per site keeps edits out of the tab's history.
				<iframe
					key={url}
					src={url}
					title={`Preview of ${title || url}`}
					onLoad={() => setLoadedUrl(url)}
					className={cn(
						"absolute top-0 left-0 origin-top-left border-none transition-opacity duration-300",
						!isLoaded && "opacity-0",
					)}
					style={{
						width: size.width / scale,
						height: size.height / scale,
						transform: `scale(${scale})`,
					}}
				/>
			)}
		</div>
	);
};

/** Shown while the site loads: Moody floats above a shimmering caption. */
const LoadingPage = () => {
	const shouldReduceMotion = useReducedMotion();

	return (
		<div
			role="status"
			className="absolute inset-0 flex flex-col items-center justify-center gap-4"
		>
			<motion.div
				animate={shouldReduceMotion ? undefined : { y: [0, -8, 0] }}
				transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
			>
				{/* Cut-out eyes show the card through, so they always match it. */}
				<Logo eyes="cutout" className="size-20 text-secondary" />
			</motion.div>
			{/* A light band in a wider gradient, swept left to right across the text. */}
			<motion.p
				className="bg-[linear-gradient(110deg,var(--muted-foreground)_40%,var(--foreground)_50%,var(--muted-foreground)_60%)] bg-[length:250%_100%] bg-clip-text text-sm text-transparent"
				animate={
					shouldReduceMotion
						? undefined
						: { backgroundPosition: ["100% 0%", "0% 0%"] }
				}
				transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
			>
				grabbing the site for you...
			</motion.p>
		</div>
	);
};
