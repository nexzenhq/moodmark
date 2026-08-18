import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavButtonProps = ComponentProps<typeof Button> & {
	active?: boolean;
};

export function NavButton({ active, className, ...props }: NavButtonProps) {
	return (
		<Button
			variant="ghost"
			// size="icon"
			data-active={active || undefined}
			aria-pressed={active}
			className={cn(
				"h-full rounded-[8px] text-foreground/55 hover:bg-foreground/8 hover:text-foreground",
				active &&
					"bg-primary/20 text-primary hover:bg-primary/25 hover:text-primary",
				className,
			)}
			{...props}
		/>
	);
}
