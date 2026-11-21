import type { ComponentProps } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { navPopoverContentClassName } from "./nav-popover";
import { Noise } from "./noise";

/** Waits like a native tooltip, so passing over the nav opens nothing. */
const OPEN_DELAY_MS = 450;

/** A hover/focus card for a nav button, in the nav's own glass style. */
const NavTooltip = ({
	children,
	...props
}: ComponentProps<typeof TooltipPrimitive.Root>) => (
	<TooltipPrimitive.Provider delayDuration={OPEN_DELAY_MS}>
		<TooltipPrimitive.Root {...props}>{children}</TooltipPrimitive.Root>
	</TooltipPrimitive.Provider>
);

const NavTooltipTrigger = (
	props: ComponentProps<typeof TooltipPrimitive.Trigger>,
) => <TooltipPrimitive.Trigger {...props} />;

const NavTooltipContent = ({
	className,
	children,
	sideOffset = 15,
	...props
}: ComponentProps<typeof TooltipPrimitive.Content>) => (
	<TooltipPrimitive.Portal>
		<TooltipPrimitive.Content
			data-slot="tooltip-content"
			side="top"
			sideOffset={sideOffset}
			className={cn(
				navPopoverContentClassName,
				"z-50 origin-(--radix-tooltip-content-transform-origin) text-xs duration-100 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95",
				className,
			)}
			{...props}
		>
			<Noise className="-z-10 rounded-[12px]" />
			{children}
		</TooltipPrimitive.Content>
	</TooltipPrimitive.Portal>
);

export { NavTooltip, NavTooltipTrigger, NavTooltipContent };
