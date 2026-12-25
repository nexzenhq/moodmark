import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavButtonProps = ComponentProps<typeof Button> & {
  active?: boolean;
};

export function NavButton({ active, className, ...props }: NavButtonProps) {
  return (
    <Button
      variant="nav"
      // size="icon"
      data-active={active || undefined}
      aria-pressed={active}
      className={cn(
        "h-full rounded-[8px] data-[state=open]:bg-[#F76F53]/25 data-[state=open]:text-[#F76F53] data-active:bg-[#F76F53]/25 data-active:text-[#F76F53] data-active:hover:bg-[#F76F53]/35",
        className,
      )}
      {...props}
    />
  );
}
