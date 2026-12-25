import type { SyntheticEvent } from "react";
import { useStore } from "@nanostores/react";
import {
  ArrowUpRight,
  Circle,
  Diamond,
  Eraser,
  Frame,
  Hand,
  Minus,
  MousePointer2,
  PanelRight,
  Pencil,
  Play,
  Redo2,
  Shapes,
  Square,
  Type,
  Undo2,
} from "lucide-react";
import { CanvasBoardMenu } from "@/components/bottom-nav/actions/canvas-board-menu";
import { CanvasMoreMenu } from "@/components/bottom-nav/actions/canvas-more-menu";
import {
  NavDropdown,
  NavDropdownContent,
  NavDropdownItem,
  NavDropdownTrigger,
} from "@/components/bottom-nav/base/nav-dropdown";
import {
  BarButton,
  handleCanvasMenuClose,
} from "@/components/canvas/bar-button";
import type { CanvasTool } from "@/lib/canvas/controller-types";
import { cn } from "@/lib/utils";
import {
  $canvasController,
  $canvasHistory,
  $canvasInteractiveId,
  $canvasLive,
  $canvasNativeUi,
  $canvasTool,
  $canvasTrayOpen,
  setCanvasLive,
  setCanvasTrayOpen,
} from "@/stores/canvas";

type ToolOption = { tool: CanvasTool; label: string; icon: typeof Square };

const SELECT: ToolOption = {
  tool: "selection",
  label: "Select (V)",
  icon: MousePointer2,
};
const HAND: ToolOption = { tool: "hand", label: "Pan (H)", icon: Hand };
const SHAPES: ToolOption[] = [
  { tool: "rectangle", label: "Rectangle (R)", icon: Square },
  { tool: "diamond", label: "Diamond (D)", icon: Diamond },
  { tool: "ellipse", label: "Ellipse (O)", icon: Circle },
  { tool: "line", label: "Line (L)", icon: Minus },
  { tool: "frame", label: "Frame (F)", icon: Frame },
];
const DRAWING: ToolOption[] = [
  { tool: "arrow", label: "Arrow (A)", icon: ArrowUpRight },
  { tool: "freedraw", label: "Draw (P)", icon: Pencil },
  { tool: "text", label: "Text (T)", icon: Type },
  { tool: "eraser", label: "Eraser (E)", icon: Eraser },
];
const ALL_TOOLS = [SELECT, HAND, ...SHAPES, ...DRAWING];

/** Tools act on the canvas, so clicking one leaves the keyboard there. */
const keepCanvasFocus = (event: SyntheticEvent) => event.preventDefault();

export const CanvasActions = () => {
  const ready = useStore($canvasController) !== null;
  const interactive = useStore($canvasInteractiveId) !== "";
  const nativeUi = useStore($canvasNativeUi);
  const disabled = !ready || interactive;

  return (
    <>
      <CanvasBoardMenu />
      {!nativeUi && (
        <>
          <WideTools disabled={disabled} />
          <NarrowTools disabled={disabled} />
        </>
      )}
      {!nativeUi && <HistoryButtons disabled={disabled} />}
      <CanvasMoreMenu />
      <LiveButton />
      <TrayButton />
    </>
  );
};

type ToolsProps = { disabled: boolean };

const ToolButton = ({
  option: { tool, label, icon: Icon },
  disabled,
}: {
  option: ToolOption;
  disabled: boolean;
}) => {
  const controller = useStore($canvasController);
  const active = useStore($canvasTool) === tool;
  return (
    <BarButton
      label={label}
      active={active}
      disabled={disabled}
      onPointerDown={keepCanvasFocus}
      onMouseDown={keepCanvasFocus}
      onClick={() => controller?.setTool(tool)}
    >
      <Icon />
    </BarButton>
  );
};

const WideTools = ({ disabled }: ToolsProps) => (
  <div className="hidden h-full items-center gap-1 lg:flex">
    <ToolButton option={SELECT} disabled={disabled} />
    <ToolButton option={HAND} disabled={disabled} />
    <ToolMenu
      label="Shapes"
      options={SHAPES}
      fallbackIcon={Shapes}
      disabled={disabled}
    />
    {DRAWING.map((option) => (
      <ToolButton key={option.tool} option={option} disabled={disabled} />
    ))}
  </div>
);

const NarrowTools = ({ disabled }: ToolsProps) => (
  <div className="flex h-full items-center lg:hidden">
    <ToolMenu
      label="Tools"
      options={ALL_TOOLS}
      fallbackIcon={MousePointer2}
      disabled={disabled}
    />
  </div>
);

type ToolMenuProps = {
  label: string;
  options: ToolOption[];
  fallbackIcon: typeof Square;
  disabled: boolean;
};

/** Several tools behind one button, which shows the one in use. */
const ToolMenu = ({
  label,
  options,
  fallbackIcon,
  disabled,
}: ToolMenuProps) => {
  const controller = useStore($canvasController);
  const tool = useStore($canvasTool);
  const current = options.find((option) => option.tool === tool);
  const Icon = current?.icon ?? fallbackIcon;
  return (
    <NavDropdown>
      <NavDropdownTrigger asChild>
        <BarButton
          label={label}
          active={current !== undefined}
          disabled={disabled}
        >
          <Icon />
        </BarButton>
      </NavDropdownTrigger>
      <NavDropdownContent
        side="top"
        sideOffset={15}
        onCloseAutoFocus={handleCanvasMenuClose}
      >
        {options.map(({ tool: value, label: name, icon: OptionIcon }) => (
          <NavDropdownItem
            key={value}
            onSelect={() => controller?.setTool(value)}
            className={cn(value === tool && "text-[#F76F53]")}
          >
            <OptionIcon />
            {name}
          </NavDropdownItem>
        ))}
      </NavDropdownContent>
    </NavDropdown>
  );
};

const TrayButton = () => {
  const open = useStore($canvasTrayOpen);
  return (
    <BarButton
      label={
        open ? "Close the tray (Shift+I)" : "Add moodmarks and media (Shift+I)"
      }
      active={open}
      onPointerDown={keepCanvasFocus}
      onMouseDown={keepCanvasFocus}
      onClick={() => setCanvasTrayOpen(!open)}
    >
      <PanelRight />
      <span className="max-sm:sr-only">Add</span>
    </BarButton>
  );
};

const LiveButton = () => {
  const live = useStore($canvasLive);
  return (
    <BarButton
      label={live ? "Turn live sites off" : "Turn live sites on"}
      active={live}
      onPointerDown={keepCanvasFocus}
      onMouseDown={keepCanvasFocus}
      onClick={() => setCanvasLive(!live)}
    >
      <Play className={cn(live && "fill-current")} />
      <span className="max-sm:sr-only">Live</span>
    </BarButton>
  );
};

const HistoryButtons = ({ disabled }: ToolsProps) => {
  const controller = useStore($canvasController);
  const { canUndo, canRedo } = useStore($canvasHistory);
  return (
    <>
      <BarButton
        label="Undo"
        disabled={disabled || !canUndo}
        onPointerDown={keepCanvasFocus}
        onMouseDown={keepCanvasFocus}
        onClick={() => controller?.run("undo")}
      >
        <Undo2 />
      </BarButton>
      <BarButton
        label="Redo"
        disabled={disabled || !canRedo}
        onPointerDown={keepCanvasFocus}
        onMouseDown={keepCanvasFocus}
        onClick={() => controller?.run("redo")}
      >
        <Redo2 />
      </BarButton>
    </>
  );
};
