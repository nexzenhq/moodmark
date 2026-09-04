import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SettingsSectionProps = {
	eyebrow: string;
	title: string;
	description: string;
	children: ReactNode;
	className?: string;
};

export const SettingsSection = ({
	eyebrow,
	title,
	description,
	children,
	className,
}: SettingsSectionProps) => (
	<section
		className={cn(
			"grid gap-6 border-b border-border p-5 sm:p-7 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10",
			className,
		)}
	>
		<div className="lg:pt-1">
			<p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
				{eyebrow}
			</p>
			<h2 className="font-instrument text-3xl leading-tight italic">{title}</h2>
			<p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
				{description}
			</p>
		</div>
		<div className="flex min-w-0 flex-col gap-5">{children}</div>
	</section>
);
