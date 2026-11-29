import type { ReactNode } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** Copies text and confirms it with a toast. */
export const copyText = async (text: string, label: string) => {
	try {
		await navigator.clipboard.writeText(text);
		toast.success(`Copied ${label}`);
	} catch (cause) {
		console.error("Could not copy.", cause);
		toast.error("Could not copy.");
	}
};

export const formatShare = (share: number) =>
	share >= 0.1 ? `${Math.round(share * 100)}%` : `${(share * 100).toFixed(1)}%`;

/** Dark text on light colours, light text on dark ones (by OKLCH lightness). */
export const readableTextClass = (lightness: number) =>
	lightness > 0.62 ? "text-black/75" : "text-white/85";

type AnalysisSectionProps = {
	title: string;
	count?: number;
	description?: string;
	children: ReactNode;
	className?: string;
};

export const AnalysisSection = ({
	title,
	count,
	description,
	children,
	className,
}: AnalysisSectionProps) => (
	<section className={cn("flex flex-col gap-3", className)}>
		<header className="flex items-baseline gap-2">
			<h3 className="font-instrument text-2xl leading-none italic">
				{title}
				<span className="font-extrabold text-primary not-italic">.</span>
			</h3>
			{count !== undefined && (
				<span className="text-xs text-muted-foreground tabular-nums">
					{count}
				</span>
			)}
			{description && (
				<span className="ml-auto text-xs text-muted-foreground">
					{description}
				</span>
			)}
		</header>
		{children}
	</section>
);

export const SubHeading = ({ children }: { children: ReactNode }) => (
	<h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
		{children}
	</h4>
);
