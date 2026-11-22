import * as React from "react";
import {
	Popover,
	PopoverAnchor,
	PopoverArrow,
	PopoverContent,
	PopoverDescription,
	PopoverHeader,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Noise } from "./noise";

export const navPopoverContentClassName =
	"dark relative w-fit gap-0 rounded-[12px] border bg-[#1F1F1F]/80 p-2.5 text-[#D1CFC0] shadow-[0_16px_40px_rgba(0,0,0,0.22)] ring-0 backdrop-blur-[32px] before:hidden dark:bg-[#1F1F1F]/75 border-[#363636]";

function NavPopover({ ...props }: React.ComponentProps<typeof Popover>) {
	return <Popover {...props} />;
}

function NavPopoverTrigger({
	...props
}: React.ComponentProps<typeof PopoverTrigger>) {
	return <PopoverTrigger {...props} />;
}

function NavPopoverAnchor({
	...props
}: React.ComponentProps<typeof PopoverAnchor>) {
	return <PopoverAnchor {...props} />;
}

function NavPopoverContent({
	className,
	children,
	arrow = false,
	...props
}: React.ComponentProps<typeof PopoverContent> & {
	/** Points at the trigger, for popovers that may not sit right above it. */
	arrow?: boolean;
}) {
	return (
		<PopoverContent
			className={cn(navPopoverContentClassName, className)}
			{...props}
		>
			<Noise className="-z-10 rounded-[12px]" />
			{children}
			{arrow && (
				// Same tint and border as the panel, with no edge along the panel,
				// so the point reads as part of it.
				<PopoverArrow asChild width={16} height={8}>
					<svg
						viewBox="0 0 16 8"
						className="-mt-px overflow-visible"
						aria-hidden
					>
						<path d="M0 0 L8 8 L16 0 Z" className="fill-[#1F1F1F]/75" />
						<path
							d="M0 0 L8 8 L16 0"
							fill="none"
							className="stroke-[#363636]"
							strokeWidth={1}
						/>
					</svg>
				</PopoverArrow>
			)}
		</PopoverContent>
	);
}

function NavPopoverHeader({
	className,
	...props
}: React.ComponentProps<typeof PopoverHeader>) {
	return (
		<PopoverHeader className={cn("text-[#D1CFC0]", className)} {...props} />
	);
}

function NavPopoverTitle({
	className,
	...props
}: React.ComponentProps<typeof PopoverTitle>) {
	return (
		<PopoverTitle className={cn("text-[#D1CFC0]", className)} {...props} />
	);
}

function NavPopoverDescription({
	className,
	...props
}: React.ComponentProps<typeof PopoverDescription>) {
	return (
		<PopoverDescription
			className={cn("text-[#D1CFC0]/55", className)}
			{...props}
		/>
	);
}

export {
	NavPopover,
	NavPopoverAnchor,
	NavPopoverTrigger,
	NavPopoverContent,
	NavPopoverHeader,
	NavPopoverTitle,
	NavPopoverDescription,
};
