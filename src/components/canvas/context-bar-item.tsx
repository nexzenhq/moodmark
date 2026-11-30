import {
	Camera,
	CirclePlay,
	Monitor,
	MousePointerClick,
	Play,
	Smartphone,
	SquareArrowOutUpRight,
	Tablet,
	Zap,
} from "lucide-react";
import { BarButton, BarDivider } from "@/components/canvas/bar-button";
import type { CanvasController } from "@/lib/canvas/controller-types";
import { DEFAULT_SITE_WIDTH } from "@/lib/canvas/item-data";
import type {
	CanvasItemData,
	CanvasSiteData,
	CanvasSiteMode,
} from "@/types/canvas";

type ContextBarItemProps = {
	id: string;
	item: CanvasItemData;
	controller: CanvasController;
};

/** Controls for one selected site, video or linked image. */
export const ContextBarItem = ({
	id,
	item,
	controller,
}: ContextBarItemProps) => {
	const openUrl = item.kind === "site" ? item.url : (item.pageUrl ?? item.url);
	return (
		<>
			{item.kind === "site" && (
				<SiteControls id={id} site={item} controller={controller} />
			)}
			{item.kind === "video" && (item.url || item.pageUrl) && (
				<BarButton
					label="Play video (Enter)"
					onClick={() => controller.interact(id)}
				>
					<Play />
					Play
				</BarButton>
			)}
			<BarButton label="Open in a new tab" asChild>
				<a href={openUrl} target="_blank" rel="noopener noreferrer">
					<SquareArrowOutUpRight />
				</a>
			</BarButton>
			<BarDivider />
		</>
	);
};

const MODES = [
	{ mode: "auto", label: "Follow the Live toggle", icon: Zap },
	{ mode: "live", label: "Keep live", icon: CirclePlay },
	{ mode: "static", label: "Keep as a screenshot", icon: Camera },
] satisfies { mode: CanvasSiteMode; label: string; icon: typeof Zap }[];

const WIDTHS = [
	{ width: DEFAULT_SITE_WIDTH, label: "Desktop width", icon: Monitor },
	{ width: 820, label: "Tablet width", icon: Tablet },
	{ width: 390, label: "Phone width", icon: Smartphone },
];

type SiteControlsProps = {
	id: string;
	site: CanvasSiteData;
	controller: CanvasController;
};

const SiteControls = ({ id, site, controller }: SiteControlsProps) => (
	<>
		<BarButton
			label="Use this site (Enter)"
			onClick={() => controller.interact(id)}
		>
			<MousePointerClick />
			Interact
		</BarButton>
		<BarDivider />
		{MODES.map(({ mode, label, icon: Icon }) => (
			<BarButton
				key={mode}
				label={label}
				active={site.mode === mode}
				onClick={() => controller.updateSite(id, { mode })}
			>
				<Icon />
			</BarButton>
		))}
		<BarDivider />
		{WIDTHS.map(({ width, label, icon: Icon }) => (
			<BarButton
				key={width}
				label={label}
				active={site.siteWidth === width}
				onClick={() => controller.updateSite(id, { siteWidth: width })}
			>
				<Icon />
			</BarButton>
		))}
		<BarDivider />
	</>
);
