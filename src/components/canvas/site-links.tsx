import { useCallback, type SyntheticEvent } from "react";
import { useStore } from "@nanostores/react";
import { ExternalLink } from "lucide-react";
import type { Underlay, UnderlayItem } from "@/lib/canvas/underlay";
import { cn } from "@/lib/utils";
import { $canvasTool } from "@/stores/canvas";

/** Tools that draw must be able to start under a link. */
const POINTING_TOOLS = new Set(["selection", "hand"]);

type SiteLinksProps = { items: readonly UnderlayItem[]; underlay: Underlay };

/**
 * An "open in a new tab" icon at each site's corner. Above the canvas, so it
 * can be clicked, in a layer that moves and zooms with the sites.
 */
export const SiteLinks = ({ items, underlay }: SiteLinksProps) => {
  const clickable = POINTING_TOOLS.has(useStore($canvasTool));

  const setLayer = useCallback(
    (layer: HTMLDivElement | null) => {
      if (!layer) return;
      // Scrolling over a link pans and zooms the canvas under it.
      const handleWheel = (event: WheelEvent) => {
        event.preventDefault();
        layer
          .closest(".moodmark-canvas")
          ?.querySelector("canvas.interactive")
          ?.dispatchEvent(new WheelEvent("wheel", event));
      };
      layer.addEventListener("wheel", handleWheel, { passive: false });
      const removeLayer = underlay.addLayer(layer);
      return () => {
        layer.removeEventListener("wheel", handleWheel);
        removeLayer();
      };
    },
    [underlay],
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <div
        ref={setLayer}
        className="absolute top-0 left-0 size-0 origin-top-left"
      >
        {items.map(({ id, data }) =>
          data.kind === "site" ? (
            <SiteLink
              key={id}
              id={id}
              url={data.url}
              title={data.title}
              clickable={clickable}
              underlay={underlay}
            />
          ) : null,
        )}
      </div>
    </div>
  );
};

type SiteLinkProps = {
  id: string;
  url: string;
  title: string;
  clickable: boolean;
  underlay: Underlay;
};

/** A click leaves the keyboard with the canvas. */
const keepCanvasFocus = (event: SyntheticEvent) => event.preventDefault();

const SiteLink = ({ id, url, title, clickable, underlay }: SiteLinkProps) => {
  const setNode = useCallback(
    (node: HTMLDivElement | null) =>
      node ? underlay.setNode(id, node) : undefined,
    [id, underlay],
  );
  const label = `Open ${title || url} in a new tab`;

  return (
    <div ref={setNode} className="absolute">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        aria-label={label}
        title={label}
        onPointerDown={keepCanvasFocus}
        onMouseDown={keepCanvasFocus}
        onDoubleClick={(event) => event.stopPropagation()}
        className={cn(
          // Clear of the corner's resize handle, whose size is the same at any zoom.
          "absolute bottom-full left-full mb-[calc(8px/var(--zoom))] ml-[calc(8px/var(--zoom))] p-1 text-neutral-500 transition-colors hover:text-[#F76F53]",
          clickable && "pointer-events-auto",
        )}
      >
        <ExternalLink className="size-5" />
      </a>
    </div>
  );
};
