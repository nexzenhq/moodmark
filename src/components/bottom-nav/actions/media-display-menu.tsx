import { useStore } from "@nanostores/react";
import { Eye } from "lucide-react";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
	NavPopover,
	NavPopoverContent,
	NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import { Switch } from "@/components/ui/switch";
import {
	$mediaDisplay,
	toggleMediaDisplay,
	type MediaDisplay,
	type MediaDisplayKey,
} from "@/stores/media";

const KIND_OPTIONS = [
	{ key: "images", label: "Images" },
	{ key: "videos", label: "Videos" },
] satisfies { key: MediaDisplayKey; label: string }[];

const CARD_OPTIONS = [
	{ key: "title", label: "Title" },
	{ key: "link", label: "Link" },
	{ key: "buttons", label: "Buttons" },
	{ key: "tags", label: "Tags" },
] satisfies { key: MediaDisplayKey; label: string }[];

/** Anything hidden lights the button, like an active filter. */
const isCustomized = (display: MediaDisplay) =>
	Object.values(display).some((shown) => !shown);

const DisplayToggle = ({
	optionKey,
	label,
	checked,
}: {
	optionKey: MediaDisplayKey;
	label: string;
	checked: boolean;
}) => (
	<label className="flex h-8 cursor-pointer items-center justify-between gap-4 rounded-[8px] px-2 text-sm hover:bg-[#050505]/30">
		{label}
		<Switch
			checked={checked}
			onCheckedChange={() => toggleMediaDisplay(optionKey)}
			aria-label={`Show ${label.toLowerCase()}`}
			className="data-[state=checked]:bg-[#F76F53] data-[state=unchecked]:bg-[#050505]/60 dark:data-[state=unchecked]:bg-[#050505]/60 [&_[data-slot=switch-thumb]]:bg-[#D1CFC0]!"
		/>
	</label>
);

/** The eye menu: which media the board shows, and which card parts. */
export function MediaDisplayMenu() {
	const display = useStore($mediaDisplay);
	const customized = isCustomized(display);

	return (
		<NavPopover>
			<NavPopoverTrigger asChild>
				<NavButton
					active={customized}
					aria-label={
						customized ? "Display options, some hidden" : "Display options"
					}
					className="size-8"
				>
					<Eye className="size-4" />
				</NavButton>
			</NavPopoverTrigger>
			<NavPopoverContent
				side="top"
				align="center"
				sideOffset={15}
				arrow
				className="w-[220px] p-1.5"
			>
				{KIND_OPTIONS.map(({ key, label }) => (
					<DisplayToggle
						key={key}
						optionKey={key}
						label={label}
						checked={display[key]}
					/>
				))}
				<div className="mx-2 my-1.5 h-px bg-[#D1CFC0]/15" />
				{CARD_OPTIONS.map(({ key, label }) => (
					<DisplayToggle
						key={key}
						optionKey={key}
						label={label}
						checked={display[key]}
					/>
				))}
			</NavPopoverContent>
		</NavPopover>
	);
}
