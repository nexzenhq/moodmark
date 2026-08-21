import { useRef } from "react";
import { useStore } from "@nanostores/react";
import { cn } from "@/lib/utils";
import {
	NavPopover,
	NavPopoverContent,
	NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import { MousePointer2, Download, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel, FieldGroup } from "@/components/ui/field";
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
				className="-mr-1.5 w-fit py-1.5 pr-2"
			>
				<div className="flex items-center justify-center gap-2">
					<div className="">
						<p className="text-xs font-medium opacity-75">Selected</p>
						<h3 className="-mt-[1px] text-sm font-semibold">
							<span className="font-bold text-primary">00</span> Moodmarks
						</h3>
					</div>
					<div className="flex gap-1">
						<Field>
							<NavButton asChild className="h-9 cursor-pointer gap-1.5 px-2.5">
								<FieldLabel className="">
									<Checkbox className="border-none dark:bg-foreground/20" />
									Select All
								</FieldLabel>
							</NavButton>
						</Field>

						<NavButton className="h-9 gap-1.5 px-2.5">
							<Download className="size-4.5 rotate-180" />
							Export
						</NavButton>
						<NavButton className="h-9 gap-1.5 px-2.5 shadow dark:bg-[#6c2227]/80 dark:text-destructive">
							<Trash2 className="size-4.5" />
							Delete
						</NavButton>
					</div>
				</div>
			</NavPopoverContent>
		</NavPopover>
	);
}
