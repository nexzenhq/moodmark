export type DummyFind = {
  id: string;
  title: string;
  blurb: string;
  tag: string;
};

export const DUMMY_FINDS: DummyFind[] = [
  {
    id: "obys",
    title: "Obys Agency",
    blurb: "Kinetic type, grain, and a scroll that actually earns it.",
    tag: "studio",
  },
  {
    id: "cercle",
    title: "Cercle Magazine",
    blurb: "Editorial grid with a film-still palette.",
    tag: "magazine",
  },
  {
    id: "pangram",
    title: "Pangram Pangram",
    blurb: "Type foundry site that sells the faces by using them.",
    tag: "type",
  },
  {
    id: "poolsuite",
    title: "Poolsuite FM",
    blurb: "A radio that looks like a 90s hotel lobby console.",
    tag: "product",
  },
];

export const matchesExploreQuery = (find: DummyFind, query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    find.title.toLowerCase().includes(needle) ||
    find.blurb.toLowerCase().includes(needle) ||
    find.tag.toLowerCase().includes(needle)
  );
};
