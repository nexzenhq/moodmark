import { useStore } from "@nanostores/react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import { $boardLive, setBoardLive } from "@/stores/board";

type LiveToggleProps = {
	className?: string;
};

const LABEL = "Live previews";

/**
 * On: every card shows its site live. Off: cards show screenshots and load
 * the site only on hover, which is much lighter on low-end devices.
 */
export function LiveToggle({ className }: LiveToggleProps) {
	const live = useStore($boardLive);

	const handleClick = () => setBoardLive(!live);

	return (
		<NavButton
			active={live}
			aria-label={LABEL}
			title={live ? "Live previews on" : "Live previews off"}
			className={cn(
				"size-8 data-active:bg-[rgb(58_190_95)]/25 data-active:text-[rgb(58_190_95)] data-active:hover:bg-[rgb(58_190_95)]/35",
				className,
			)}
			onClick={handleClick}
		>
			<Play className={cn("size-4", live && "fill-current")} />
			<span className="sr-only">{LABEL}</span>
		</NavButton>
	);
}
