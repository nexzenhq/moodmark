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

/** The panel's tinted, blurred glass, shared by the panel and its arrow. */
const panelGlassClassName =
  "bg-[#1F1F1F]/80 backdrop-blur-[32px] dark:bg-[#1F1F1F]/75";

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
      className={cn(
        navPopoverContentClassName,
        // The glass moves to a layer, so the panel isn't a backdrop root
        // and the arrow can blur the page behind it too.
        arrow &&
          "isolate bg-transparent backdrop-blur-none dark:bg-transparent",
        className,
      )}
      {...props}
    >
      {arrow && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 -z-10 rounded-[12px]",
            panelGlassClassName,
          )}
        />
      )}
      <Noise className="-z-10 rounded-[12px]" />
      {children}
      {arrow && (
        // The same glass and grain clipped to a triangle, so the point
        // is drawn exactly like the panel; it overlaps the panel's edge
        // by a pixel so no border shows across its base.
        <PopoverArrow asChild>
          <span className="relative -mt-px block h-2 w-4">
            {/* A blur only samples what's under its own box: this one
						    reaches well into the panel so the point blurs the same
						    area as the panel above it, then shows only the point. */}
            <span
              className={cn(
                "absolute -inset-x-6 -top-8 bottom-0 [clip-path:polygon(24px_32px,40px_32px,32px_40px)]",
                panelGlassClassName,
              )}
            >
              <Noise />
            </span>
            <svg
              viewBox="0 0 16 8"
              aria-hidden
              className="absolute inset-0 size-full overflow-visible"
            >
              <path
                d="M0 0 L8 8 L16 0"
                fill="none"
                className="stroke-[#363636]"
                strokeWidth={1}
              />
            </svg>
          </span>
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
