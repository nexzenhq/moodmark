import { Sparkles } from "lucide-react";
import { useStore } from "@nanostores/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DUMMY_FINDS,
  matchesExploreQuery,
} from "@/components/explore/fixtures";
import { $exploreQuery } from "@/stores/explore";
import { ExploreActions } from "@/components/bottom-nav/actions/explore-actions";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
  id: "explore",
  label: "Inspirations",
  icon: "sparkles",
  order: 20,
} satisfies MoodmarkPageMetadata;

// Lets the auto-discovered registry load this page's nav controls
// without maintaining a separate page-to-actions map.
export const PageActions = ExploreActions;

const ExplorePage = () => {
  const query = useStore($exploreQuery);
  const finds = DUMMY_FINDS.filter((find) => matchesExploreQuery(find, query));

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Explore
        </p>
        <h1 className="font-instrument text-4xl italic">Inspirations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cheap list, so unmatched rows can unmount.
        </p>
      </div>
      {finds.length === 0 ? (
        <p className="font-instrument text-xl text-muted-foreground italic">
          No inspirations match.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {finds.map((find) => (
            <li
              key={find.id}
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
      )}
    </div>
  );
};

export default ExplorePage;
