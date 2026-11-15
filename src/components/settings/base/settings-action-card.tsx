import type { ComponentProps, ReactNode } from "react";
import { SettingsCard } from "@/components/settings/settings-section";
import { cn } from "@/lib/utils";

type SettingsActionCardProps = Omit<ComponentProps<"div">, "title"> & {
	icon: ReactNode;
	title: string;
	description: string;
	destructive?: boolean;
	/** Optional layer rendered over the card, e.g. a drop-zone hint. */
	overlay?: ReactNode;
};

export const SettingsActionCard = ({
	icon,
	title,
	description,
	destructive = false,
	overlay,
	className,
	children,
	...props
}: SettingsActionCardProps) => (
	<SettingsCard
		className={cn(
			"relative flex flex-wrap items-center gap-x-4 gap-y-3",
			className,
		)}
		{...props}
	>
		<span
			aria-hidden
			className={cn(
				"flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d1cfc0]/15 [&_svg]:size-4",
				destructive && "bg-destructive/25 text-[#ff6b88]",
			)}
		>
			{icon}
		</span>
		<div className="min-w-32 flex-1">
			<p className="text-base leading-tight">{title}</p>
			<p className="mt-1 text-xs leading-relaxed opacity-60">{description}</p>
		</div>
		{children}
		{overlay}
	</SettingsCard>
);
