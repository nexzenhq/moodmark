import { useState } from "react";
import { HoverCard } from "radix-ui";
import { ExternalLink } from "lucide-react";
import { navPopoverContentClassName } from "@/components/bottom-nav/base/nav-popover";
import { getTechIconUrl } from "@/lib/analysis/tech-source";
import type { DetectedTech } from "@/lib/analysis/types";
import { cn } from "@/lib/utils";
import { AnalysisSection } from "./shared";

/** Long enough that sweeping across the badges opens nothing. */
const OPEN_DELAY_MS = 250;
const CLOSE_DELAY_MS = 120;

/**
 * The tech's icon on a light tile, since many logos are dark on transparent.
 * Without an icon, or when it fails to load (offline), its first letter.
 */
const TechIcon = ({
	tech,
	className,
}: {
	tech: DetectedTech;
	className?: string;
}) => {
	const [failed, setFailed] = useState(false);
	const src = getTechIconUrl(tech.icon);

	return (
		<span
			aria-hidden
			className={cn(
				"flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-white/90 p-0.5 text-[0.6rem] font-semibold text-black/70",
				className,
			)}
		>
			{src && !failed ? (
				<img
					src={src}
					alt=""
					loading="lazy"
					decoding="async"
					onError={() => setFailed(true)}
					className="size-full object-contain"
				/>
			) : (
				tech.name.charAt(0).toUpperCase()
			)}
		</span>
	);
};

const TechCard = ({ tech }: { tech: DetectedTech }) => (
	<div className="flex w-72 flex-col gap-2.5">
		<div className="flex items-center gap-2.5">
			<TechIcon tech={tech} className="size-8 rounded-md p-1 text-sm" />
			<div className="flex min-w-0 flex-col">
				<span className="truncate text-sm font-medium text-[#EDEBDD]">
					{tech.name}
					{tech.version && (
						<span className="ml-1.5 font-normal text-[#D1CFC0]/60">
							{tech.version}
						</span>
					)}
				</span>
				{tech.categories.length > 0 && (
					<span className="text-[#D1CFC0]/60">
						{tech.categories.join(" · ")}
					</span>
				)}
			</div>
		</div>
		{tech.description && (
			<p className="leading-relaxed text-[#D1CFC0]/85">{tech.description}</p>
		)}
		<div className="flex flex-col gap-1">
			<span className="text-[0.65rem] font-medium tracking-wide text-[#D1CFC0]/50 uppercase">
				Detected via
			</span>
			<ul className="flex flex-col gap-0.5 font-mono text-[0.68rem] text-[#D1CFC0]/75">
				{tech.evidence.map((item) => (
					<li key={item} className="truncate" title={item}>
						{item}
					</li>
				))}
			</ul>
		</div>
		<div className="flex items-center justify-between gap-2 border-t border-[#363636] pt-2">
			<span className="text-[#D1CFC0]/50 tabular-nums">
				{tech.confidence < 100
					? `${tech.confidence}% confident`
					: "Confident match"}
			</span>
			{tech.website && (
				<a
					href={tech.website}
					target="_blank"
					rel="noopener noreferrer"
					className="flex items-center gap-1 text-[#EDEBDD] underline-offset-2 hover:underline"
				>
					Website
					<ExternalLink className="size-3" />
				</a>
			)}
		</div>
	</div>
);

const TechBadge = ({ tech }: { tech: DetectedTech }) => (
	<HoverCard.Root openDelay={OPEN_DELAY_MS} closeDelay={CLOSE_DELAY_MS}>
		<HoverCard.Trigger asChild>
			<a
				href={tech.website || undefined}
				target="_blank"
				rel="noopener noreferrer"
				tabIndex={0}
				aria-label={`${tech.name}${tech.version ? ` ${tech.version}` : ""}${tech.categories.length > 0 ? `, ${tech.categories.join(", ")}` : ""}`}
				className="flex h-7 items-center gap-1.5 rounded-full border border-border bg-foreground/5 py-1 pr-2.5 pl-1 text-xs font-medium transition-colors outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/40"
			>
				<TechIcon tech={tech} className="size-5 rounded-full" />
				{tech.name}
				{tech.version && (
					<span className="font-normal text-muted-foreground">
						{tech.version}
					</span>
				)}
			</a>
		</HoverCard.Trigger>
		<HoverCard.Portal>
			<HoverCard.Content
				side="top"
				align="start"
				sideOffset={8}
				collisionPadding={12}
				className={cn(
					navPopoverContentClassName,
					"z-50 p-3 text-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
				)}
			>
				<TechCard tech={tech} />
			</HoverCard.Content>
		</HoverCard.Portal>
	</HoverCard.Root>
);

export const StackSection = ({ stack }: { stack: DetectedTech[] }) => (
	<AnalysisSection title="Stack" count={stack.length}>
		{stack.length > 0 ? (
			<ul className="flex flex-wrap gap-1.5">
				{stack.map((tech) => (
					<li key={tech.name}>
						<TechBadge tech={tech} />
					</li>
				))}
			</ul>
		) : (
			<p className="text-sm text-muted-foreground">
				No known technologies found on this page.
			</p>
		)}
	</AnalysisSection>
);
