import { useStore } from "@nanostores/react";
import { Image, Play, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
	NavTooltip,
	NavTooltipContent,
	NavTooltipTrigger,
} from "@/components/bottom-nav/base/nav-tooltip";
import { $boardLive, setBoardLive } from "@/stores/board";

type LiveToggleProps = {
	className?: string;
};

type Mode = {
	live: boolean;
	label: string;
	icon: LucideIcon;
	/** Icon tile and "On" chip colour; Live matches the toggle's green. */
	accentClassName: string;
	summary: string;
	/** How much the mode asks of the device. */
	weight: string;
};

const MODES: Mode[] = [
	{
		live: true,
		label: "Live",
		icon: Play,
		accentClassName: "bg-[rgb(58_190_95)]/15 text-[rgb(58_190_95)]",
		summary: "Real sites in every card",
		weight: "Heavier",
	},
	{
		live: false,
		label: "Preview",
		icon: Image,
		accentClassName: "bg-sky-400/15 text-sky-400",
		summary: "Screenshots, hover to load",
		weight: "Lighter",
	},
];

const LABEL = "Live previews";

/**
 * On: every card shows its site live. Off: cards show screenshots and load
 * the site only on hover, which is much lighter on low-end devices.
 * Hovering or focusing the button compares the two modes.
 */
export function LiveToggle({ className }: LiveToggleProps) {
	const live = useStore($boardLive);

	const handleClick = () => setBoardLive(!live);

	return (
		<NavTooltip>
			<NavTooltipTrigger asChild>
				<NavButton
					active={live}
					aria-label={LABEL}
					className={cn(
						"size-8 data-active:bg-[rgb(58_190_95)]/25 data-active:text-[rgb(58_190_95)] data-active:hover:bg-[rgb(58_190_95)]/35",
						className,
					)}
					onClick={handleClick}
				>
					<Play className={cn("size-4", live && "fill-current")} />
					<span className="sr-only">{LABEL}</span>
				</NavButton>
			</NavTooltipTrigger>
			<NavTooltipContent className="p-1.5">
				<ul className="flex flex-col gap-0.5">
					{MODES.map((mode) => (
						<ModeRow key={mode.label} mode={mode} active={mode.live === live} />
					))}
				</ul>
			</NavTooltipContent>
		</NavTooltip>
	);
}

/** One mode in a line; the current one is lifted and marked "On". */
const ModeRow = ({ mode, active }: { mode: Mode; active: boolean }) => {
	const { icon: Icon } = mode;

	return (
		<li
			className={cn(
				"flex items-center gap-2 rounded-[8px] py-1.5 pr-2.5 pl-1.5",
				active ? "bg-white/[0.06]" : "opacity-55",
			)}
		>
			<span
				className={cn(
					"flex size-6 shrink-0 items-center justify-center rounded-[6px]",
					mode.accentClassName,
				)}
				aria-hidden
			>
				<Icon className={cn("size-3", mode.live && "fill-current")} />
			</span>
			<div className="flex flex-col">
				<p className="flex items-center gap-1.5 text-xs font-medium text-[#D1CFC0]">
					{mode.label}
					{active && (
						<span
							className={cn(
								"rounded-full px-1.5 text-[9px] leading-4 font-semibold tracking-wide uppercase",
								mode.accentClassName,
							)}
						>
							On
						</span>
					)}
				</p>
				<p className="text-[11px] text-[#D1CFC0]/55">{mode.summary}</p>
			</div>
			<span className="ml-auto pl-4 text-[10px] text-[#D1CFC0]/40">
				{mode.weight}
			</span>
		</li>
	);
};
