import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type SettingsPillProps = ComponentProps<"button"> & {
  selected: boolean;
  count?: number | null;
};

export const SettingsPill = ({
  selected,
  count,
  className,
  children,
  ...props
}: SettingsPillProps) => (
  <button
    type="button"
    aria-pressed={selected}
    className={cn(
      "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-[#d1cfc0]/15 px-2.5 text-xs font-medium whitespace-nowrap text-[#d1cfc0] transition-colors outline-none hover:bg-[#d1cfc0]/25 focus-visible:ring-2 focus-visible:ring-[#d1cfc0]/35 aria-pressed:bg-[#f76f53]/25 aria-pressed:text-[#f76f53] aria-pressed:hover:bg-[#f76f53]/35 [&_svg]:size-3 [&_svg]:shrink-0",
      className,
    )}
    {...props}
  >
    {children}
    {count != null && (
      <span className="font-normal tabular-nums opacity-60">{count}</span>
    )}
  </button>
);
