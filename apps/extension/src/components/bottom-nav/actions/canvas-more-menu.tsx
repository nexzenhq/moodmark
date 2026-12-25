import { useStore } from "@nanostores/react";
import {
  CircleHelp,
  Copy,
  Ellipsis,
  Grid3x3,
  ImageDown,
  LayoutGrid,
  Lock,
  Maximize,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  NavDropdown,
  NavDropdownCheckboxItem,
  NavDropdownContent,
  NavDropdownItem,
  NavDropdownSeparator,
  NavDropdownTrigger,
} from "@/components/bottom-nav/base/nav-dropdown";
import {
  BarButton,
  handleCanvasMenuClose,
} from "@/components/canvas/bar-button";
import {
  $canvasController,
  $canvasGrid,
  $canvasToolLocked,
  $canvasZoom,
} from "@/stores/canvas";

const ZOOM_STEP = 1.25;

/** Keeps the menu open, so zooming in steps needs one opening. */
const stayOpen = (action?: () => void) => (event: Event) => {
  event.preventDefault();
  action?.();
};

export const CanvasMoreMenu = () => {
  const controller = useStore($canvasController);
  const zoom = useStore($canvasZoom);
  const grid = useStore($canvasGrid);
  const locked = useStore($canvasToolLocked);

  return (
    <NavDropdown>
      <NavDropdownTrigger asChild>
        <BarButton label="Zoom and more" disabled={!controller}>
          <span className="tabular-nums max-sm:hidden">
            {Math.round(zoom * 100)}%
          </span>
          <Ellipsis />
        </BarButton>
      </NavDropdownTrigger>
      <NavDropdownContent
        side="top"
        align="end"
        sideOffset={15}
        onCloseAutoFocus={handleCanvasMenuClose}
        className="w-56"
      >
        <NavDropdownItem
          onSelect={stayOpen(() => controller?.zoomBy(ZOOM_STEP))}
        >
          <ZoomIn />
          Zoom in
        </NavDropdownItem>
        <NavDropdownItem
          onSelect={stayOpen(() => controller?.zoomBy(1 / ZOOM_STEP))}
        >
          <ZoomOut />
          Zoom out
        </NavDropdownItem>
        <NavDropdownItem onSelect={() => controller?.resetZoom()}>
          <span className="w-4.5 text-center text-[11px]">1:1</span>
          Actual size
        </NavDropdownItem>
        <NavDropdownItem onSelect={() => controller?.zoomToFit()}>
          <Maximize />
          Fit to screen
        </NavDropdownItem>
        <NavDropdownSeparator />
        <NavDropdownItem onSelect={() => controller?.organize()}>
          <LayoutGrid />
          Tidy up
        </NavDropdownItem>
        <NavDropdownCheckboxItem
          checked={grid}
          onSelect={stayOpen(() => controller?.toggleGrid())}
        >
          <Grid3x3 />
          Grid
        </NavDropdownCheckboxItem>
        <NavDropdownCheckboxItem
          checked={locked}
          onSelect={stayOpen(() => controller?.toggleToolLock())}
        >
          <Lock />
          Keep tool selected
        </NavDropdownCheckboxItem>
        <NavDropdownSeparator />
        <NavDropdownItem onSelect={() => void controller?.exportPng()}>
          <ImageDown />
          Export as PNG
        </NavDropdownItem>
        <NavDropdownItem onSelect={() => void controller?.copyPng()}>
          <Copy />
          Copy as PNG
        </NavDropdownItem>
        <NavDropdownSeparator />
        <NavDropdownItem onSelect={() => controller?.openHelp()}>
          <CircleHelp />
          Shortcuts
        </NavDropdownItem>
      </NavDropdownContent>
    </NavDropdown>
  );
};
