import type { ReactNode, SyntheticEvent } from "react";
import { useStore } from "@nanostores/react";
import { ContextBarItem } from "@/components/canvas/context-bar-item";
import { ContextBarStyle } from "@/components/canvas/context-bar-style";
import { ContextBarArrange } from "@/components/canvas/context-bar-arrange";
import { getItemPlayer } from "@/lib/canvas/players";
import { Noise } from "@/components/bottom-nav/base/noise";
import {
  $canvasController,
  $canvasInteractiveId,
  $canvasNativeUi,
  $canvasSelection,
  $canvasStyle,
} from "@/stores/canvas";

/** Options for the selection or the active tool, above the nav. */
export const ContextBar = () => {
  const controller = useStore($canvasController);
  const selection = useStore($canvasSelection);
  const style = useStore($canvasStyle);
  const interactive = useStore($canvasInteractiveId) !== "";
  const nativeUi = useStore($canvasNativeUi);
  const [id] = selection.ids;

  if (!controller || interactive || nativeUi) return null;
  if (!id && !style) return null;
  // A player has no modes or widths to choose from.
  if (getItemPlayer(selection.item)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center">
      <ContextBarSurface>
        {selection.item && id && (
          <ContextBarItem
            id={id}
            item={selection.item}
            controller={controller}
          />
        )}
        {!selection.item && style && (
          <ContextBarStyle
            style={style}
            imageFileId={selection.imageFileId}
            controller={controller}
          />
        )}
        {id && (
          <ContextBarArrange selection={selection} controller={controller} />
        )}
      </ContextBarSurface>
    </div>
  );
};

/**
 * Buttons never take focus, so shortcuts and text editing carry on. Events
 * from open popovers bubble here through React too; those keep their focus.
 */
const keepCanvasFocus = (event: SyntheticEvent<HTMLElement>) => {
  if (event.currentTarget.contains(event.target as Node))
    event.preventDefault();
};

const ContextBarSurface = ({ children }: { children: ReactNode }) => (
  // The buttons inside are the focus targets; the bar itself must never pull focus off the canvas.
  // oxlint-disable-next-line jsx-a11y/interactive-supports-focus
  <div
    role="toolbar"
    aria-label="Selection options"
    onPointerDown={keepCanvasFocus}
    onMouseDown={keepCanvasFocus}
    className="dark pointer-events-auto relative isolate flex max-w-full flex-wrap items-center justify-center gap-1 overflow-hidden rounded-[12px] border border-[#363636] bg-[#1F1F1F]/82 p-1.5 text-[#D1CFC0] shadow-[0_16px_40px_rgba(0,0,0,0.22)] backdrop-blur-[32px]"
  >
    <Noise className="-z-10" />
    {children}
  </div>
);
