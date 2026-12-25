import {
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "@/lib/utils";
import { clampEditPanelWidth, EDIT_PANEL_WIDTH } from "@/stores/edit-preview";

/** The preview's smallest width plus the gap before the panel, in px. */
const PREVIEW_RESERVED_WIDTH = 416;
const KEY_STEP = 16;
const KEY_STEP_LARGE = 64;

type PanelResizeHandleProps = {
  width: number;
  onResize: (width: number) => void;
  onResizeEnd: (width: number) => void;
  className?: string;
};

/**
 * Drags the side panel's left edge: left widens it, right gives the preview
 * more room. Arrow keys move it in steps (Shift for larger ones).
 */
export const PanelResizeHandle = ({
  width,
  onResize,
  onResizeEnd,
  className,
}: PanelResizeHandleProps) => {
  const dragRef = useRef<{ x: number; start: number; max: number } | null>(
    null,
  );
  const lastWidthRef = useRef(width);

  const getLayout = (handle: HTMLElement) =>
    handle.closest<HTMLElement>('[data-slot="edit-layout"]');

  /** The widest the panel can be and still leave the preview its room. */
  const getMaxWidth = (handle: HTMLElement) => {
    const layout = getLayout(handle);
    if (!layout) return EDIT_PANEL_WIDTH.max;
    return Math.max(
      EDIT_PANEL_WIDTH.min,
      Math.min(
        EDIT_PANEL_WIDTH.max,
        layout.clientWidth - PREVIEW_RESERVED_WIDTH,
      ),
    );
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const max = getMaxWidth(event.currentTarget);
    // The panel may be showing narrower than its saved width.
    const start = Math.min(width, max);
    dragRef.current = { x: event.clientX, start, max };
    // Pointer capture doesn't reach across the preview's site, so the
    // preview stops taking the pointer until the drag ends.
    getLayout(event.currentTarget)?.setAttribute("data-resizing", "");
    lastWidthRef.current = start;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const next = Math.min(
      drag.max,
      clampEditPanelWidth(drag.start - (event.clientX - drag.x)),
    );
    lastWidthRef.current = next;
    onResize(next);
  };

  const handleDragEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    getLayout(event.currentTarget)?.removeAttribute("data-resizing");
    onResizeEnd(lastWidthRef.current);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    const delta = { ArrowLeft: step, ArrowRight: -step }[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    const max = getMaxWidth(event.currentTarget);
    onResizeEnd(
      Math.min(max, clampEditPanelWidth(Math.min(width, max) + delta)),
    );
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the side panel"
      aria-valuenow={width}
      aria-valuemin={EDIT_PANEL_WIDTH.min}
      aria-valuemax={EDIT_PANEL_WIDTH.max}
      // A focusable separator is the ARIA window splitter pattern; arrow keys resize it.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      title="Drag to resize"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleDragEnd}
      onLostPointerCapture={handleDragEnd}
      onKeyDown={handleKeyDown}
      className={cn(
        // A bar in the gap left of the panel, lit while hovered, focused or dragged.
        "group/resize pointer-events-auto absolute inset-y-0 -left-4 z-10 flex w-4 cursor-col-resize touch-none items-center justify-center outline-none",
        className,
      )}
    >
      <span className="h-12 w-1 rounded-full bg-[#D1CFC0]/0 transition-colors group-hover/resize:bg-[#D1CFC0]/40 group-focus-visible/resize:bg-[#D1CFC0]/60 group-active/resize:bg-[#D1CFC0]/60" />
    </div>
  );
};
