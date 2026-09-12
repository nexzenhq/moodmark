import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SettingsButtonProps = ComponentProps<typeof Button> & {
	active?: boolean;
};

export function SettingsButton({
	className,
	active,
	variant = "nav",
	...props
}: SettingsButtonProps) {
	return (
		<Button
			variant={variant}
			data-active={active || undefined}
			aria-pressed={active}
			className={cn(
				"h-9 rounded-[8px] border-none backdrop-blur-sm data-active:bg-[#F76F53]/25 data-active:text-[#F76F53] data-active:hover:bg-[#F76F53]/35",
				className,
			)}
			{...props}
		/>
	);
}
