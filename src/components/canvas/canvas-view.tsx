import "@/lib/canvas/asset-path";
import "@/lib/canvas/cut-outs";
import "@excalidraw/excalidraw/index.css";
import "./canvas.css";
import "./context-menu.css";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { toast } from "sonner";
import { CanvasEditor } from "@/components/canvas/canvas-editor";
import { CanvasTray } from "@/components/canvas/canvas-tray";
import { ContextBar } from "@/components/canvas/context-bar";
import { useCanvasBoards } from "@/hooks/use-canvas-boards";
import { useTheme } from "@/hooks/use-theme";
import { loadSiteShots } from "@/lib/bookmarks/site-shots";
import { loadScene, type LoadedScene } from "@/lib/canvas/scene";
import { loadSitePictures } from "@/lib/canvas/site-pictures";
import { cn } from "@/lib/utils";
import {
  $canvasBoardId,
  $canvasBoards,
  $canvasController,
  $canvasEmpty,
  $canvasTool,
} from "@/stores/canvas";

type Loaded = { boardId: string; scene: LoadedScene };

const loadBoard = async (boardId: string, isCurrent: () => boolean) => {
  const scene = await loadScene(boardId);
  const elementIds = new Set(scene.elements.map(({ id }) => id));
  await loadSitePictures(boardId, elementIds, isCurrent);
  return scene;
};

/** The open board, its tray and its context bar. */
const CanvasView = () => {
  useCanvasBoards();
  const { dark } = useTheme();
  const boardId = useStore($canvasBoardId);
  const board = useStore($canvasBoards).find(({ id }) => id === boardId);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const latestBoardRef = useRef(boardId);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the opened board from storage
  useEffect(() => {
    latestBoardRef.current = boardId;
    if (!boardId) return;
    const isCurrent = () => latestBoardRef.current === boardId;
    void Promise.all([loadBoard(boardId, isCurrent), loadSiteShots()])
      .then(([scene]) => {
        // Another board was opened while this one was read.
        if (isCurrent()) setLoaded({ boardId, scene });
      })
      .catch((cause) => {
        console.error("Could not load the board.", cause);
        toast.error("Could not load this board.");
      });
  }, [boardId]);

  return (
    <main className="relative size-full overflow-hidden">
      {/* Excalidraw shows colors inverted in dark mode; so is the board's. */}
      <div
        className={cn(
          "absolute inset-0",
          dark && "hue-rotate-180 invert-[0.93]",
        )}
        style={{ backgroundColor: board?.background }}
      />
      {loaded?.boardId === boardId && (
        <CanvasEditor
          key={boardId}
          boardId={boardId}
          scene={loaded.scene}
          dark={dark}
        />
      )}
      <EmptyHint />
      <ContextBar />
      <CanvasTray />
    </main>
  );
};

/** Under a board with nothing on it yet. Clicks go through to the canvas. */
const EmptyHint = () => {
  const ready = useStore($canvasController) !== null;
  const empty = useStore($canvasEmpty);
  const drawing = useStore($canvasTool) !== "selection";
  if (!ready || !empty || drawing) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 pb-20 text-center select-none">
      <p className="font-instrument text-4xl text-foreground/80 italic">
        An empty canvas.
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">
        Open <strong className="font-semibold">Add</strong> to drag in moodmarks
        and media, drop or paste an image, or start drawing.
      </p>
    </div>
  );
};

export default CanvasView;
