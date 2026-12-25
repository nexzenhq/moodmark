import { useStore } from "@nanostores/react";
import {
  DisplayMenu,
  DisplayMenuDivider,
  DisplaySwitch,
} from "@/components/bottom-nav/base/display-menu";
import {
  $mediaDisplay,
  toggleMediaDisplay,
  type MediaDisplayKey,
} from "@/stores/media";

const KIND_OPTIONS = [
  { key: "images", label: "Images" },
  { key: "videos", label: "Videos" },
] satisfies { key: MediaDisplayKey; label: string }[];

const CARD_OPTIONS = [
  { key: "title", label: "Title" },
  { key: "link", label: "Link" },
  { key: "buttons", label: "Buttons" },
  { key: "tags", label: "Tags" },
] satisfies { key: MediaDisplayKey; label: string }[];

/** The eye menu: which media the board shows, and which card parts. */
export function MediaDisplayMenu() {
  const display = useStore($mediaDisplay);
  const customized = Object.values(display).some((shown) => !shown);

  return (
    <DisplayMenu customized={customized}>
      {KIND_OPTIONS.map(({ key, label }) => (
        <DisplaySwitch
          key={key}
          label={label}
          checked={display[key]}
          onCheckedChange={() => toggleMediaDisplay(key)}
        />
      ))}
      <DisplayMenuDivider />
      {CARD_OPTIONS.map(({ key, label }) => (
        <DisplaySwitch
          key={key}
          label={label}
          checked={display[key]}
          onCheckedChange={() => toggleMediaDisplay(key)}
        />
      ))}
    </DisplayMenu>
  );
}
