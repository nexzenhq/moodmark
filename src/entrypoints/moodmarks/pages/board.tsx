import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const DUMMY_MARKS = [
	{
		title: "Studio Freight",
		url: "freight.studio",
		tags: ["portfolio", "dark"],
		swatch: "bg-secondary",
	},
	{
		title: "Savee.it",
		url: "savee.it",
		tags: ["moodboard"],
		swatch: "bg-primary/70",
	},
	{
		title: "Godly",
		url: "godly.website",
		tags: ["gallery", "eComm"],
		swatch: "bg-card",
	},
	{
		title: "Lapa Ninja",
		url: "lapa.ninja",
		tags: ["landing"],
		swatch: "bg-muted",
	},
	{
		title: "Dither Me Timbers",
		url: "dither.obys.agency",
		tags: ["tool", "colorful"],
		swatch: "bg-primary",
	},
	{
		title: "Darkzine",
		url: "darkzine.site",
		tags: ["editorial"],
		swatch: "bg-foreground",
	},
];

export const BoardPage = () => {
	return (
		<div className="mx-auto flex w-full flex-col gap-6">
			<div>
				<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Board
				</p>
				<h1 className="font-instrument text-4xl italic">Moodmarks</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Dummy board so you can tell this page apart from the others.
				</p>
			</div>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-3">
				{DUMMY_MARKS.map((mark) => (
					<article
						key={mark.url}
						className="overflow-hidden rounded-2xl border border-border bg-card/40"
					>
						<div className={cn("h-28 w-full", mark.swatch)} />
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
					</article>
				))}
			</div>
		</div>
	);
};
