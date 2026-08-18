import { memo } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DummyMark } from "./fixtures";

type BoardCardPreviewProps = {
	mark: DummyMark;
};

/**
 * Stand-in for the future iframe. Keep this memoized on `mark.id` only so
 * search/view/filter re-renders never reload the embedded page.
 */
export const BoardCardPreview = memo(
	function BoardCardPreview({ mark }: BoardCardPreviewProps) {
		return (
			<>
				<div
					data-preview
					className={cn("h-28 w-full", mark.swatch)}
					aria-hidden
				/>
				<div className="flex flex-col gap-2 p-3">
					<h2 className="text-sm font-semibold">{mark.title}</h2>
					<p className="text-xs text-muted-foreground">{mark.url}</p>
					<div className="flex flex-wrap gap-1">
						{mark.tags.map((tag) => (
							<Badge key={tag} variant="secondary">
								{tag}
							</Badge>
						))}
					</div>
				</div>
			</>
		);
	},
	(prev, next) => prev.mark.id === next.mark.id,
);
