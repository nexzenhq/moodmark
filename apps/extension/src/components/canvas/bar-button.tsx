import type { ComponentProps, ReactNode } from "react";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
  NavPopover,
  NavPopoverContent,
  NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import { cn } from "@/lib/utils";
import { $canvasController } from "@/stores/canvas";

type BarButtonProps = ComponentProps<typeof NavButton> & { label: string };

/** An icon button with a name, for the nav and the context bar. */
export const BarButton = ({ label, className, ...props }: BarButtonProps) => (
  <NavButton
    aria-label={label}
    title={label}
    className={cn("h-8 min-w-8 px-2 [&_svg]:size-4", className)}
    {...props}
  />
);

/** The canvas gets the keyboard back when a menu closes. */
export const handleCanvasMenuClose = (event: Event) => {
  event.preventDefault();
  $canvasController.get()?.focus();
};

type BarPopoverProps = {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
};

export const BarPopover = ({
  label,
  trigger,
  children,
  className,
}: BarPopoverProps) => (
  <NavPopover>
    <NavPopoverTrigger asChild>
      <BarButton label={label}>{trigger}</BarButton>
    </NavPopoverTrigger>
    <NavPopoverContent
      side="top"
      align="center"
      sideOffset={15}
      onCloseAutoFocus={handleCanvasMenuClose}
      className={cn("flex-row flex-wrap gap-1 p-2", className)}
    >
      {children}
    </NavPopoverContent>
  </NavPopover>
);

export const BarDivider = () => (
  <span aria-hidden className="mx-0.5 h-5 w-px bg-[#D1CFC0]/15" />
);
