import * as React from "react";
import {
	DropdownMenu,
	DropdownMenuPortal,
	DropdownMenuTrigger,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuItem,
	DropdownMenuCheckboxItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuSub,
	DropdownMenuSubTrigger,
	DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Noise } from "./noise";

const navDropdownContentClassName =
	"dark w-fit rounded-[12px] border border-[#42423F] bg-[#252523]/85 p-2.5 text-[#D1CFC0] shadow-[0_16px_40px_rgba(0,0,0,0.22)] ring-0 backdrop-blur-[32px] before:hidden dark:bg-[#252523]/85 **:data-[slot$=-item]:focus:bg-[#D1CFC0]/12 **:data-[slot$=-item]:data-highlighted:bg-[#D1CFC0]/12 **:data-[slot$=-separator]:bg-[#D1CFC0]/18 **:data-[slot$=-trigger]:focus:bg-[#D1CFC0]/12 **:data-[slot$=-trigger]:aria-expanded:bg-[#D1CFC0]/12!";

const navDropdownItemClassName =
	"h-8 rounded-[7px] px-2.5 py-0 text-[15px] font-medium text-[#D1CFC0] focus:bg-[#D1CFC0]/12 focus:text-[#D1CFC0] focus:**:text-[#D1CFC0] not-data-[variant=destructive]:focus:**:text-[#D1CFC0] data-open:bg-[#D1CFC0]/12 data-open:text-[#D1CFC0] [&_svg:not([class*='size-'])]:size-5";

const navDropdownCheckedItemClassName = cn(
	navDropdownItemClassName,
	"**:data-[slot$='item-indicator']:hidden data-checked:bg-[#D1CFC0]/14 data-checked:text-[#D1CFC0] data-checked:**:text-[#D1CFC0]",
);

function NavDropdown({ ...props }: React.ComponentProps<typeof DropdownMenu>) {
	return <DropdownMenu {...props} />;
}

function NavDropdownPortal({
	...props
}: React.ComponentProps<typeof DropdownMenuPortal>) {
	return <DropdownMenuPortal {...props} />;
}

function NavDropdownTrigger({
	...props
}: React.ComponentProps<typeof DropdownMenuTrigger>) {
	return <DropdownMenuTrigger {...props} />;
}

function NavDropdownContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
	return (
		<DropdownMenuContent
			className={cn(navDropdownContentClassName, className)}
			{...props}
		>
			<Noise className="-z-10" />
			{children}
		</DropdownMenuContent>
	);
}

function NavDropdownGroup({
	...props
}: React.ComponentProps<typeof DropdownMenuGroup>) {
	return <DropdownMenuGroup {...props} />;
}

function NavDropdownItem({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuItem>) {
	return (
		<DropdownMenuItem
			className={cn(navDropdownItemClassName, className)}
			{...props}
		/>
	);
}

function NavDropdownCheckboxItem({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuCheckboxItem>) {
	return (
		<DropdownMenuCheckboxItem
			className={cn(navDropdownCheckedItemClassName, className)}
			{...props}
		/>
	);
}

function NavDropdownRadioGroup({
	...props
}: React.ComponentProps<typeof DropdownMenuRadioGroup>) {
	return <DropdownMenuRadioGroup {...props} />;
}

function NavDropdownRadioItem({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuRadioItem>) {
	return (
		<DropdownMenuRadioItem
			className={cn(navDropdownCheckedItemClassName, className)}
			{...props}
		/>
	);
}

function NavDropdownLabel({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuLabel>) {
	return (
		<DropdownMenuLabel
			className={cn("text-[#D1CFC0]/55", className)}
			{...props}
		/>
	);
}

function NavDropdownSeparator({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuSeparator>) {
	return (
		<DropdownMenuSeparator
			className={cn("-mx-0.5 my-2 bg-[#D1CFC0]/18", className)}
			{...props}
		/>
	);
}

function NavDropdownShortcut({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuShortcut>) {
	return (
		<DropdownMenuShortcut
			className={cn(
				"text-[#D1CFC0]/55 group-focus/dropdown-menu-item:text-[#D1CFC0]",
				className,
			)}
			{...props}
		/>
	);
}

function NavDropdownSub({
	...props
}: React.ComponentProps<typeof DropdownMenuSub>) {
	return <DropdownMenuSub {...props} />;
}

function NavDropdownSubTrigger({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuSubTrigger>) {
	return (
		<DropdownMenuSubTrigger
			className={cn(navDropdownItemClassName, className)}
			{...props}
		/>
	);
}

function NavDropdownSubContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof DropdownMenuSubContent>) {
	return (
		<DropdownMenuSubContent
			className={cn(navDropdownContentClassName, className)}
			{...props}
		>
			<Noise className="-z-10" />
			{children}
		</DropdownMenuSubContent>
	);
}

export {
	NavDropdown,
	NavDropdownPortal,
	NavDropdownTrigger,
	NavDropdownContent,
	NavDropdownGroup,
	NavDropdownLabel,
	NavDropdownItem,
	NavDropdownCheckboxItem,
	NavDropdownRadioGroup,
	NavDropdownRadioItem,
	NavDropdownSeparator,
	NavDropdownShortcut,
	NavDropdownSub,
	NavDropdownSubTrigger,
	NavDropdownSubContent,
};
