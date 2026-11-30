import { memo, useCallback, useState } from "react";
import { useStore } from "@nanostores/react";
import { Globe, ImageOff, Play } from "lucide-react";
import { SiteLoading } from "@/components/moodmarks/site-loading";
import { useSitePicture } from "@/hooks/use-site-picture";
import { useSiteShot } from "@/hooks/use-site-shot";
import { getFaviconUrl } from "@/lib/bookmarks/favicon";
import { CANVAS_FRAME_NAME } from "@/lib/bookmarks/preview-frame";
import { getSiteShotSrc } from "@/lib/bookmarks/site-shots";
import { getSitePictureSrc } from "@/lib/canvas/site-pictures";
import { siteShotLayout } from "@/lib/canvas/site-shot";
import type { Underlay, UnderlayItem } from "@/lib/canvas/underlay";
import { cn } from "@/lib/utils";
import {
	$canvasInteractiveId,
	$canvasLiveIds,
	$canvasReloads,
} from "@/stores/canvas";
import type {
	CanvasLinkedImageData,
	CanvasSiteData,
	CanvasVideoData,
} from "@/types/canvas";

/**
 * No `allow-top-navigation`: a click in a site must never take the Moodmark
 * tab somewhere else.
 */
const SITE_SANDBOX =
	"allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads";
const SITE_LOAD_TIMEOUT_MS = 12_000;

type CanvasItemProps = { item: UnderlayItem; underlay: Underlay };

/** One site, video or linked image. Placed and moved by the underlay. */
export const CanvasItem = memo(function CanvasItem({
	item: { id, data },
	underlay,
}: CanvasItemProps) {
	const interactive = useStore($canvasInteractiveId) === id;
	const live = useStore($canvasLiveIds).includes(id);

	const setNode = useCallback(
		(node: HTMLDivElement | null) =>
			node ? underlay.setNode(id, node) : undefined,
		[id, underlay],
	);

	return (
		<div
			ref={setNode}
			data-canvas-item={id}
			inert={!interactive}
			className={cn(
				"absolute overflow-hidden rounded-[6px] bg-muted shadow-[0_4px_24px_-8px_rgb(0_0_0/45%)]",
				interactive
					? "pointer-events-auto outline-3 outline-[#F76F53]"
					: "pointer-events-none",
			)}
		>
			{data.kind === "site" && <SiteItem id={id} data={data} live={live} />}
			{data.kind === "video" && <VideoItem data={data} playing={interactive} />}
			{data.kind === "linked-image" && <LinkedImageItem data={data} />}
		</div>
	);
});

const hostOf = (url: string) =>
	URL.canParse(url) ? new URL(url).hostname : url;

/** The address as people write it: no protocol, no closing slash. */
const shortUrl = (url: string) =>
	url.replace(/^https?:\/\//i, "").replace(/\/$/, "");

type SiteItemProps = { id: string; data: CanvasSiteData; live: boolean };

const SiteItem = ({ id, data, live }: SiteItemProps) => {
	const { url, title, siteWidth } = data;
	const picture = useSitePicture(id, data);
	const shot = useSiteShot(url, siteShotLayout(siteWidth));
	const reload = useStore($canvasReloads, { keys: [id] })[id];
	const hasShot = (picture ?? shot) !== undefined;
	return (
		<>
			<SitePicture id={id} data={data} />
			{/* Keyed by address: another site never shows through a used iframe. */}
			{live && (
				<LiveSite
					key={`${reload?.frameKey ?? 0} ${url}`}
					url={url}
					title={title}
					siteWidth={siteWidth}
					hasShot={hasShot}
					reloading={reload?.loading ?? false}
				/>
			)}
		</>
	);
};

/**
 * How it last looked here, else its board screenshot, else its preview image,
 * else its icon and link. One that fails to load gives way to the next.
 */
const SitePicture = ({ id, data }: Omit<SiteItemProps, "live">) => {
	const { url, ogImage, siteWidth } = data;
	const shot = useSiteShot(url, siteShotLayout(siteWidth));
	const picture = useSitePicture(id, data);
	const [failed, setFailed] = useState<readonly string[]>([]);

	const still = [
		picture && getSitePictureSrc(picture),
		shot && getSiteShotSrc(shot),
	].find((src) => src !== undefined && !failed.includes(src));
	const preview = ogImage && !failed.includes(ogImage) ? ogImage : undefined;
	const src = still ?? preview;

	if (src)
		return (
			<img
				key={src}
				src={src}
				alt=""
				draggable={false}
				onError={() => setFailed((sources) => [...sources, src])}
				className={cn(
					"absolute top-0 left-0 w-full max-w-none",
					still ? "h-auto" : "h-full object-cover",
				)}
			/>
		);
	return (
		<div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center">
			{/* Laid out like the loader that takes its place (`SiteLoading`). */}
			<SiteIcon url={url} />
			<p className="max-w-full truncate text-lg text-muted-foreground">
				{shortUrl(url)}
			</p>
		</div>
	);
};

const ICON_SIZE = 128;

/** The site's icon, large; most sites have one bigger than a favicon. */
const SiteIcon = ({ url }: { url: string }) => {
	const [failed, setFailed] = useState(false);
	const src = getFaviconUrl(url, undefined, ICON_SIZE);
	if (!src || failed)
		return <Globe className="size-16 text-muted-foreground" />;
	return (
		<img
			src={src}
			alt=""
			draggable={false}
			onError={() => setFailed(true)}
			className="size-16 rounded-xl object-contain"
		/>
	);
};

type LiveSiteProps = {
	url: string;
	title: string;
	siteWidth: number;
	/** Its screenshot stays in view while it loads. */
	hasShot: boolean;
	/** Its page is being loaded again, and stays in view meanwhile. */
	reloading: boolean;
};

const LiveSite = ({
	url,
	title,
	siteWidth,
	hasShot,
	reloading,
}: LiveSiteProps) => {
	const [status, setStatus] = useState<"loading" | "loaded" | "failed">(
		"loading",
	);

	// Cross-origin frames report nothing but `load`, so a site that never
	// fires it is called failed after a while.
	const setFrame = useCallback((frame: HTMLIFrameElement | null) => {
		if (!frame) return;
		const timer = setTimeout(
			() => setStatus((now) => (now === "loading" ? "failed" : now)),
			SITE_LOAD_TIMEOUT_MS,
		);
		return () => clearTimeout(timer);
	}, []);

	return (
		<>
			<iframe
				ref={setFrame}
				name={CANVAS_FRAME_NAME}
				src={url}
				title={title || url}
				sandbox={SITE_SANDBOX}
				onLoad={(event) => {
					// Read by `site-capture.ts`.
					event.currentTarget.dataset.loadedAt = String(Date.now());
					setStatus("loaded");
				}}
				style={{ width: siteWidth }}
				className={cn(
					"absolute top-0 left-0 h-(--item-height) origin-top-left scale-(--item-scale) border-0 bg-white transition-opacity duration-300 dark:bg-[#121212]",
					status !== "loaded" && "opacity-0",
				)}
			/>
			{status === "loading" && !hasShot && (
				<SiteLoading
					caption={shortUrl(url)}
					className="absolute inset-0 bg-muted p-4"
				/>
			)}
			{((status === "loading" && hasShot) ||
				(status === "loaded" && reloading)) && (
				<span className="absolute inset-x-0 top-0 h-1 animate-pulse bg-[#F76F53]" />
			)}
			{status === "failed" && (
				<SiteLoading failed className="absolute inset-0 bg-muted p-4" />
			)}
		</>
	);
};

const VideoItem = ({
	data,
	playing,
}: {
	data: CanvasVideoData;
	playing: boolean;
}) => {
	const { url, posterUrl, pageUrl, title } = data;
	return (
		<>
			{url ? (
				<video
					src={url}
					poster={posterUrl}
					controls={playing}
					autoPlay={playing}
					muted={!playing}
					// Stops when the video is left: a new element starts paused.
					key={String(playing)}
					playsInline
					preload="metadata"
					className="absolute inset-0 size-full bg-black object-contain"
				/>
			) : (
				posterUrl && (
					<img
						src={posterUrl}
						alt={title}
						draggable={false}
						className="absolute inset-0 size-full object-cover"
					/>
				)
			)}
			{!url && !posterUrl && (
				<p className="absolute inset-0 flex items-center justify-center p-4 text-center text-foreground">
					{title || hostOf(pageUrl ?? "")}
				</p>
			)}
			{!playing && (
				<span className="absolute top-1/2 left-1/2 flex size-12 -translate-1/2 items-center justify-center rounded-full bg-black/60 text-white">
					<Play className="size-5 fill-current" />
				</span>
			)}
		</>
	);
};

const LinkedImageItem = ({ data }: { data: CanvasLinkedImageData }) => {
	const { url, title } = data;
	const [failedUrl, setFailedUrl] = useState<string>();
	if (failedUrl === url)
		return (
			<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground">
				<ImageOff className="size-6" />
				{title || hostOf(url)}
			</div>
		);
	return (
		<img
			src={url}
			alt={title}
			draggable={false}
			onError={() => setFailedUrl(url)}
			className="absolute inset-0 size-full object-cover"
		/>
	);
};
