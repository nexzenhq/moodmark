export type DummyMark = {
	id: string;
	title: string;
	url: string;
	tags: string[];
	swatch: string;
	favourite: boolean;
};

export const DUMMY_MARKS: DummyMark[] = [
	{
		id: "freight",
		title: "Studio Freight",
		url: "freight.studio",
		tags: ["portfolio", "dark"],
		swatch: "bg-secondary",
		favourite: false,
	},
	{
		id: "savee",
		title: "Savee.it",
		url: "savee.it",
		tags: ["moodboard"],
		swatch: "bg-primary/70",
		favourite: true,
	},
	{
		id: "godly",
		title: "Godly",
		url: "godly.website",
		tags: ["gallery", "eComm"],
		swatch: "bg-card",
		favourite: false,
	},
	{
		id: "lapa",
		title: "Lapa Ninja",
		url: "lapa.ninja",
		tags: ["landing"],
		swatch: "bg-muted",
		favourite: false,
	},
	{
		id: "dither",
		title: "Dither Me Timbers",
		url: "dither.obys.agency",
		tags: ["tool", "colorful"],
		swatch: "bg-primary",
		favourite: true,
	},
	{
		id: "darkzine",
		title: "Darkzine",
		url: "darkzine.site",
		tags: ["editorial"],
		swatch: "bg-foreground",
		favourite: false,
	},
];

export const DUMMY_MARKS_BY_ID = Object.fromEntries(
	DUMMY_MARKS.map((mark) => [mark.id, mark]),
) as Record<string, DummyMark>;
