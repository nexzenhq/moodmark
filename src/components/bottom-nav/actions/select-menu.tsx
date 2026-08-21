import { useRef } from "react";
import { useStore } from "@nanostores/react";
import { cn } from "@/lib/utils";
import {
	NavPopover,
	NavPopoverContent,
	NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import { MousePointer2 } from "lucide-react";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import { $selectMenuOpen, setSelectMenuOpen } from "@/stores/nav";

type SelectMenuProps = {
	className?: string;
};

export function SelectMenu({ className }: SelectMenuProps) {
	const open = useStore($selectMenuOpen);
	const triggerRef = useRef<HTMLButtonElement>(null);

	return (
		<NavPopover open={open} onOpenChange={setSelectMenuOpen}>
			<NavPopoverTrigger asChild>
				<NavButton
					ref={triggerRef}
					active={open}
					aria-label={"Select moodmarks"}
					className={cn("size-8", className)}
				>
					<MousePointer2 className={cn("size-4", open && "fill-current")} />
					<span className="sr-only">Select moodmarks</span>
				</NavButton>
			</NavPopoverTrigger>
			<NavPopoverContent
				onInteractOutside={(event) => {
					const target = event.target as Node;
					if (triggerRef.current?.contains(target)) return;
					event.preventDefault();
				}}
				side="top"
				align="start"
				sideOffset={15}
				className="-mr-1.5 w-[280px]"
			></NavPopoverContent>
		</NavPopover>
	);
}
