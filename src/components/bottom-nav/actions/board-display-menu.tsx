import { useStore } from "@nanostores/react";
import {
  DisplayMenu,
  DisplayMenuDivider,
  DisplaySwitch,
} from "@/components/bottom-nav/base/display-menu";
import {
  $boardDisplay,
  $boardLive,
  setBoardLive,
  toggleBoardDisplay,
  type BoardDisplayKey,
} from "@/stores/board";

const CARD_OPTIONS = [
  { key: "title", label: "Title" },
  { key: "link", label: "Link" },
  { key: "buttons", label: "Buttons" },
  { key: "tags", label: "Tags" },
] satisfies { key: BoardDisplayKey; label: string }[];

/**
 * The eye menu: Live Preview, and which card parts the board shows.
 *
 * Live Preview on: every card shows its site live. Off: cards show
 * screenshots and load the site only on hover, which is much lighter.
 */
export function BoardDisplayMenu() {
  const live = useStore($boardLive);
  const display = useStore($boardDisplay);
  const customized = !live || Object.values(display).some((shown) => !shown);

  return (
    <DisplayMenu customized={customized}>
      <DisplaySwitch
        label="Live Preview"
        description="Heavier: live sites"
        ariaLabel="Live Preview"
        liveAccent
        checked={live}
        onCheckedChange={() => setBoardLive(!live)}
      />
      <DisplayMenuDivider />
      {CARD_OPTIONS.map(({ key, label }) => (
        <DisplaySwitch
          key={key}
          label={label}
          checked={display[key]}
          onCheckedChange={() => toggleBoardDisplay(key)}
        />
      ))}
    </DisplayMenu>
  );
}
