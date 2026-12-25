import {
  Grid2x2,
  Grid3x2,
  Maximize,
  Smartphone,
  StretchVertical,
} from "lucide-react";
import { useStore } from "@nanostores/react";
import {
  $boardLayout,
  $boardQuery,
  setBoardLayout,
  setBoardQuery,
  type BoardLayout,
} from "@/stores/board";
import { SelectMenu } from "@/components/bottom-nav/actions/select-menu";
import { BoardDisplayMenu } from "@/components/bottom-nav/actions/board-display-menu";
import { NavRadioGroup, NavRadioGroupItem } from "../base/nav-radio-group";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";
import { TagsMenu } from "@/components/bottom-nav/actions/tags-menu";
const layouts = [
  { value: "2grid", label: "Two-column grid", icon: Grid2x2 },
  {
    value: "moodmark-cs-threeColumn",
    label: "Three-column grid",
    icon: Grid3x2,
  },
  { value: "moodmark-cs-long", label: "Long preview", icon: StretchVertical },
  { value: "moodmark-cs-fullscreen", label: "Fullscreen", icon: Maximize },
  { value: "moodmark-cs-mobile", label: "Mobile", icon: Smartphone },
] satisfies {
  value: BoardLayout;
  label: string;
  icon: typeof Grid2x2;
}[];

export function BoardActions() {
  const query = useStore($boardQuery);
  const layout = useStore($boardLayout);

  return (
    <>
      <SelectMenu />
      <BoardDisplayMenu />
      <NavRadioGroup
        value={layout}
        onValueChange={(value) => setBoardLayout(value as BoardLayout)}
      >
        {layouts.map(({ value, label, icon: Icon }) => (
          <NavRadioGroupItem key={value} value={value} aria-label={label}>
            <Icon className="size-4.25" />
          </NavRadioGroupItem>
        ))}
      </NavRadioGroup>
      <NavSearch
        value={query}
        onChange={setBoardQuery}
        placeholder="Search moodmarks..."
      />
      <TagsMenu />
    </>
  );
}
