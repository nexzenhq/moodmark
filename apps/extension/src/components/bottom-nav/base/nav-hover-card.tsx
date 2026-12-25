import type { ComponentProps } from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { navPopoverContentClassName } from "./nav-popover";
import { Noise } from "./noise";

/** Waits like a native tooltip, so passing over the nav opens nothing. */
const OPEN_DELAY_MS = 450;
/** Time to move the pointer from the button onto the card. */
const CLOSE_DELAY_MS = 150;

/**
 * A card that opens while a nav button is hovered, in the nav's own glass
 * style. Unlike a tooltip it stays open under the pointer, so it can hold
 * buttons; the nav button itself keeps its own click.
 */
const NavHoverCard = (
  props: ComponentProps<typeof HoverCardPrimitive.Root>,
) => (
  <HoverCardPrimitive.Root
    openDelay={OPEN_DELAY_MS}
    closeDelay={CLOSE_DELAY_MS}
    {...props}
  />
);

const NavHoverCardTrigger = (
  props: ComponentProps<typeof HoverCardPrimitive.Trigger>,
) => <HoverCardPrimitive.Trigger {...props} />;

const NavHoverCardContent = ({
  className,
  children,
  sideOffset = 15,
  ...props
}: ComponentProps<typeof HoverCardPrimitive.Content>) => (
  <HoverCardPrimitive.Portal>
    <HoverCardPrimitive.Content
      data-slot="hover-card-content"
      side="top"
      sideOffset={sideOffset}
      className={cn(
        navPopoverContentClassName,
        "z-50 origin-(--radix-hover-card-content-transform-origin) text-xs duration-100 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        className,
      )}
      {...props}
    >
      <Noise className="-z-10 rounded-[12px]" />
      {children}
    </HoverCardPrimitive.Content>
  </HoverCardPrimitive.Portal>
);

export { NavHoverCard, NavHoverCardTrigger, NavHoverCardContent };
