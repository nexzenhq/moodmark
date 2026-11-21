import { useStore } from "@nanostores/react";
import { Image, Play, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
	NavHoverCard,
	NavHoverCardContent,
	NavHoverCardTrigger,
} from "@/components/bottom-nav/base/nav-hover-card";
import { $boardLive, setBoardLive } from "@/stores/board";

type LiveToggleProps = {
	className?: string;
};

type Mode = {
	live: boolean;
	label: string;
	icon: LucideIcon;
	/** Icon tile and "On" chip colour: Live Preview is the toggle's green, Static is neutral. */
	accentClassName: string;
	summary: string;
	/** How much the mode asks of the device. */
	weight: string;
};

const MODES: Mode[] = [
	{
		live: true,
		label: "Live Preview",
		icon: Play,
		accentClassName: "bg-[rgb(58_190_95)]/15 text-[rgb(58_190_95)]",
		summary: "Real sites in every card",
		weight: "Heavier",
	},
	{
		live: false,
		label: "Static",
		icon: Image,
		accentClassName: "bg-white/10 text-[#D1CFC0]",
		summary: "Screenshots, hover to load",
		weight: "Lighter",
	},
];

const LABEL = "Live Preview";

/**
 * On: every card shows its site live. Off (Static): cards show screenshots
 * and load the site only on hover, which is much lighter on low-end devices.
 *
 * Clicking the button toggles. Hovering it opens a card comparing both
 * modes, where either one can be picked directly.
 */
export function LiveToggle({ className }: LiveToggleProps) {
	const live = useStore($boardLive);

	const handleClick = () => setBoardLive(!live);

	return (
		<NavHoverCard>
			<NavHoverCardTrigger asChild>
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
			</NavHoverCardTrigger>
			<NavHoverCardContent className="p-1.5">
				<div
					role="group"
					aria-label="Site previews"
					className="flex flex-col gap-0.5"
				>
					{MODES.map((mode) => (
						<ModeButton
							key={mode.label}
							mode={mode}
							active={mode.live === live}
						/>
					))}
				</div>
			</NavHoverCardContent>
		</NavHoverCard>
	);
}

/** One mode in a line. The current one is lifted and marked "On". */
const ModeButton = ({ mode, active }: { mode: Mode; active: boolean }) => {
	const { icon: Icon } = mode;

	const handleClick = () => setBoardLive(mode.live);

	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={handleClick}
			className={cn(
				"flex items-center gap-2 rounded-[8px] py-1.5 pr-2.5 pl-1.5 text-left transition-[background-color,opacity] outline-none focus-visible:ring-1 focus-visible:ring-white/25",
				active
					? "bg-white/[0.06]"
					: "cursor-pointer opacity-70 hover:bg-white/[0.04] hover:opacity-100",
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
			<span className="flex flex-col">
				<span className="flex items-center gap-1.5 text-xs font-medium text-[#D1CFC0]">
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
				</span>
				<span className="text-[11px] text-[#D1CFC0]/75">{mode.summary}</span>
			</span>
			<span className="ml-auto pl-4 text-[11px] text-[#D1CFC0]/60">
				{mode.weight}
			</span>
		</button>
	);
};
