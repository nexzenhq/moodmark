import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DUMMY_FINDS = [
	{
		title: "Obys Agency",
		blurb: "Kinetic type, grain, and a scroll that actually earns it.",
		tag: "studio",
	},
	{
		title: "Cercle Magazine",
		blurb: "Editorial grid with a film-still palette.",
		tag: "magazine",
	},
	{
		title: "Pangram Pangram",
		blurb: "Type foundry site that sells the faces by using them.",
		tag: "type",
	},
	{
		title: "Poolsuite FM",
		blurb: "A radio that looks like a 90s hotel lobby console.",
		tag: "product",
	},
];

export const ExplorePage = () => {
	return (
		<div className="mx-auto flex w-full max-w-xl flex-col gap-6">
			<div>
				<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Explore
				</p>
				<h1 className="font-instrument text-4xl italic">Inspirations</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Fake finds. Different layout on purpose so switching is obvious.
				</p>
			</div>
			<ul className="flex flex-col gap-2">
				{DUMMY_FINDS.map((find) => (
					<li
						key={find.title}
						className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-card/40 p-4"
					>
						<div className="flex flex-col gap-1">
							<div className="flex items-center gap-2">
								<h2 className="text-sm font-semibold">{find.title}</h2>
								<Badge variant="outline">{find.tag}</Badge>
							</div>
							<p className="text-sm text-muted-foreground">{find.blurb}</p>
						</div>
						<Button size="sm" variant="secondary">
							<Sparkles data-icon="inline-start" />
							Save
						</Button>
					</li>
				))}
			</ul>
		</div>
	);
};
