import type { ReactNode } from "react";
import { Eye } from "lucide-react";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
  NavPopover,
  NavPopoverContent,
  NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type DisplayMenuProps = {
  /** Anything hidden or turned off lights the button, like an active filter. */
  customized: boolean;
  children: ReactNode;
};

/** The eye button and its popover of display switches. */
export const DisplayMenu = ({ customized, children }: DisplayMenuProps) => (
  <NavPopover>
    <NavPopoverTrigger asChild>
      <NavButton
        active={customized}
        aria-label={
          customized ? "Display options, some changed" : "Display options"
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
      {children}
    </NavPopoverContent>
  </NavPopover>
);

type DisplaySwitchProps = {
  label: string;
  /** A dim line under the label. */
  description?: string;
  checked: boolean;
  onCheckedChange: () => void;
  /** Defaults to "Show <label>". */
  ariaLabel?: string;
  /** Active track colour for the live preview control. */
  liveAccent?: boolean;
};

/** One labelled switch row. */
export const DisplaySwitch = ({
  label,
  description,
  checked,
  onCheckedChange,
  ariaLabel,
  liveAccent = false,
}: DisplaySwitchProps) => (
  <label
    className={cn(
      "flex cursor-pointer items-center justify-between gap-4 rounded-[8px] px-2 text-sm hover:bg-[#050505]/30",
      description ? "py-1.5" : "h-8",
    )}
  >
    <span className="flex min-w-0 flex-col">
      {label}
      {description && (
        <span className="text-[11px] text-[#D1CFC0]/60">{description}</span>
      )}
    </span>
    <Switch
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel ?? `Show ${label.toLowerCase()}`}
      className={cn(
        "data-[state=unchecked]:bg-[#050505]/60 dark:data-[state=unchecked]:bg-[#050505]/60 [&_[data-slot=switch-thumb]]:bg-[#D1CFC0]!",
        liveAccent
          ? "data-[state=checked]:bg-[rgb(58_190_95)]"
          : "data-[state=checked]:bg-[#F76F53]",
      )}
    />
  </label>
);

export const DisplayMenuDivider = () => (
  <div className="mx-2 my-1.5 h-px bg-[#D1CFC0]/15" />
);
