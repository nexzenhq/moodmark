import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import type { ClipboardData } from "@excalidraw/excalidraw/clipboard";
import type {
  ExcalidrawImperativeAPI,
  UIOptions,
} from "@excalidraw/excalidraw/types";
import { useStore } from "@nanostores/react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { CanvasItem } from "@/components/canvas/canvas-item";
import { SiteLinks } from "@/components/canvas/site-links";
import { Button } from "@/components/ui/button";
import {
  CANVAS_EXIT_MESSAGE,
  CANVAS_RELOAD_REQUEST,
  isReloadSiteShortcut,
} from "@/lib/bookmarks/preview-frame";
import { toKnownElements } from "@/lib/canvas/compat";
import { connectBridge } from "@/lib/canvas/bridge";
import {
  createCanvasSession,
  type CanvasSession,
} from "@/lib/canvas/controller";
import type { StoredElement } from "@/lib/canvas/db";
import { getCanvasDrag, hasCanvasDrag } from "@/lib/canvas/drag";
import { pickImages } from "@/lib/canvas/pick-images";
import { toPastedLinks } from "@/lib/canvas/item-data";
import { getItemPlayer } from "@/lib/canvas/players";
import { isPageCovered } from "@/lib/canvas/site-capture";
import type { LoadedScene } from "@/lib/canvas/scene";
import { createUnderlay, type UnderlayItem } from "@/lib/canvas/underlay";
import { imageFiles, resolveTransfer } from "@/lib/media/transfer";
import { isMac } from "@/lib/platform";
import { openImportFile } from "@/stores/import";
import {
  $canvasInteractiveId,
  $canvasNativeUi,
  $canvasSelection,
  resetCanvasEditor,
  setCanvasController,
  setCanvasNativeUi,
  takeCanvasFill,
} from "@/stores/canvas";

/** Saving, opening and exporting are ours; sites would be missing from theirs. */
const UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    changeViewBackgroundColor: false,
    clearCanvas: false,
    export: false,
    loadScene: false,
    saveAsImage: false,
    saveToActiveFile: false,
    toggleTheme: false,
  },
};

const isImage = (file: File) => file.type.startsWith("image/");
const isJson = (file: File) =>
  file.type === "application/json" || /\.json$/i.test(file.name);

/** Files, or an image dragged from a web page. Readable during the drag. */
const hasDroppable = (types: readonly string[]) =>
  ["Files", "text/uri-list", "text/html"].some((type) => types.includes(type));

/** Cmd/Ctrl+Shift+V was just pressed. Excalidraw waits as long for its paste. */
const PLAIN_PASTE_MS = 100;
let plainPasteAt = 0;

/** Set while pasted text is handled, which happens right after `onPaste`. */
let pastingText = false;

/** A link edited in Excalidraw can be any; pasted ones never get this far. */
const validateEmbeddable = (link: string) =>
  !pastingText && /^https?:\/\//i.test(link);

/** Sites are in the underlay; Excalidraw must never load one itself. */
const renderEmbeddable = () => <></>;

type CanvasEditorProps = { boardId: string; scene: LoadedScene; dark: boolean };

/** Excalidraw over the sites. Mounted afresh for each board. */
export const CanvasEditor = ({ boardId, scene, dark }: CanvasEditorProps) => {
  const [underlay] = useState(createUnderlay);
  const [items, setItems] = useState<UnderlayItem[]>([]);
  const interactiveId = useStore($canvasInteractiveId);
  // Left with a click beside it, or Escape, as in Excalidraw.
  const usingPlayer =
    getItemPlayer(items.find(({ id }) => id === interactiveId)?.data) !== null;
  const nativeUi = useStore($canvasNativeUi);
  const itemSelected = useStore($canvasSelection).item !== undefined;
  const setSitesLayer = useCallback(
    (layer: HTMLDivElement | null) =>
      layer ? underlay.addLayer(layer) : undefined,
    [underlay],
  );
  const [dragging, setDragging] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<CanvasSession | null>(null);
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const darkRef = useRef(dark);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- keeps the latest theme for canvas session callbacks without restarting the session
  useEffect(() => {
    darkRef.current = dark;
  }, [dark]);

  // The session owns timers, a channel and the store the nav reads, for as
  // long as this Excalidraw instance lives.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- owns the Excalidraw canvas session for this instance's lifetime
  useEffect(() => {
    const root = rootRef.current;
    const container = root?.querySelector<HTMLElement>(".excalidraw");
    if (!api || !root || !container) return;

    const bridge = connectBridge(api, container);
    setCanvasNativeUi(bridge === null);
    const session = createCanvasSession({
      boardId,
      api,
      root,
      container,
      bridge,
      underlay,
      savedFiles: new Set(scene.files.map(({ id }) => id)),
      isDark: () => darkRef.current,
      onItems: setItems,
      onDeleted: () => toast("This board was deleted in another tab."),
    });
    sessionRef.current = session;
    setCanvasController(session);
    // Changes made before the session existed were not heard.
    const { scrollX, scrollY, zoom } = api.getAppState();
    session.handleView(scrollX, scrollY, zoom.value);
    session.handleChange(
      api.getSceneElementsIncludingDeleted(),
      api.getAppState(),
      api.getFiles(),
    );
    session.focus();
    const fill = takeCanvasFill(boardId);
    if (fill) void session.fill(fill.siteIds, fill.mediaIds);

    // Ahead of Excalidraw, which would shrink pasted images.
    const handlePaste = (event: ClipboardEvent) => {
      if (!container.contains(document.activeElement)) return;
      const target = event.target;
      if (target instanceof HTMLTextAreaElement) return;
      const images = [...(event.clipboardData?.files ?? [])].filter(isImage);
      if (images.length === 0) return;
      event.preventDefault();
      event.stopPropagation();
      void session.addImages(images);
    };
    // Escape or the reload shortcut pressed inside a site (see `preview-frame.content.ts`).
    const handleMessage = (event: globalThis.MessageEvent<unknown>) => {
      const { data } = event;
      if (data !== CANVAS_EXIT_MESSAGE && data !== CANVAS_RELOAD_REQUEST)
        return;
      const id = $canvasInteractiveId.get();
      const frame = root.querySelector<HTMLIFrameElement>(
        `[data-canvas-item="${CSS.escape(id)}"] iframe`,
      );
      if (!frame || event.source !== frame.contentWindow) return;
      if (data === CANVAS_RELOAD_REQUEST) session.reloadSite(id);
      else session.stopInteracting();
    };
    // On the window: the context bar's buttons keep the focus once clicked.
    const handleReloadShortcut = (event: globalThis.KeyboardEvent) => {
      if (!isReloadSiteShortcut(event, isMac)) return;
      const { target } = event;
      if (
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLInputElement
      )
        return;
      // Another page or a dialog is open: the browser's own reload.
      if (!root.checkVisibility() || isPageCovered()) return;
      const { ids, item } = $canvasSelection.get();
      const id =
        $canvasInteractiveId.get() ||
        (item?.kind === "site" ? ids[0] : undefined);
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) session.reloadSite(id);
    };
    root.addEventListener("load", session.handleSiteLoad, true);
    root.addEventListener("pointermove", session.handlePointerMove);
    root.addEventListener("pointerleave", session.handlePointerLeave);
    window.addEventListener("paste", handlePaste, true);
    window.addEventListener("message", handleMessage);
    window.addEventListener("keydown", handleReloadShortcut, true);
    return () => {
      root.removeEventListener("load", session.handleSiteLoad, true);
      root.removeEventListener("pointermove", session.handlePointerMove);
      root.removeEventListener("pointerleave", session.handlePointerLeave);
      window.removeEventListener("paste", handlePaste, true);
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("keydown", handleReloadShortcut, true);
      session.destroy();
      if (sessionRef.current === session) sessionRef.current = null;
      setCanvasController(null);
      resetCanvasEditor();
    };
  }, [api, boardId, scene, underlay]);

  /** Whether Excalidraw should go on with it. */
  const handleExcalidrawPaste = (data: ClipboardData) => {
    // Elements from another Excalidraw, made ones this version knows. Changed
    // in place: Excalidraw goes on to paste this same object.
    if (data.elements)
      data.elements = toKnownElements(
        data.elements as unknown as StoredElement[],
      ) as unknown as typeof data.elements;
    pastingText = data.elements === undefined;
    setTimeout(() => (pastingText = false));

    const plain = Date.now() - plainPasteAt < PLAIN_PASTE_MS;
    const links = plain || data.elements ? [] : toPastedLinks(data.text ?? "");
    if (links.length === 0) return true;
    void sessionRef.current?.addLinks(links);
    return false;
  };

  /** Excalidraw crops an image on these; a site is opened for use instead. */
  const handleDoubleClick = (event: MouseEvent) => {
    const session = sessionRef.current;
    const itemId = session?.getSelectedItemId();
    if (!session || !itemId) return;
    // A site's link is for opening it elsewhere.
    if (event.target instanceof Element && event.target.closest("a")) return;
    event.stopPropagation();
    session.interact(itemId);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const session = sessionRef.current;
    if (!session) return;
    const command = isMac ? event.metaKey : event.ctrlKey;
    const key = event.key.toLowerCase();
    const typing =
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLInputElement;

    const intercept = (action?: () => void) => {
      event.preventDefault();
      event.stopPropagation();
      action?.();
    };
    if (command && key === "v") plainPasteAt = event.shiftKey ? Date.now() : 0;
    // Saving is automatic, and Excalidraw's own files would lose the sites.
    if (command && (key === "s" || key === "o"))
      return intercept(() => void session.flush());
    if (command && event.shiftKey && key === "e")
      return intercept(() => void session.exportPng());
    if (typing) return;
    if (event.shiftKey && event.altKey && event.code === "KeyC")
      return intercept(() => void session.copyPng());
    if (key === "9" && !command && !event.altKey)
      return intercept(
        () => void pickImages().then((files) => session.addImages(files)),
      );
    const itemId = session.getSelectedItemId();
    if (event.key === "Enter" && !command && itemId)
      intercept(() => session.activate(itemId));
  };

  const handleDragOver = (event: DragEvent) => {
    const { types } = event.dataTransfer;
    if (!hasCanvasDrag(event.dataTransfer) && !hasDroppable(types)) return;
    // Also tells the app-wide import dropzone to stand aside.
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  };

  const handleDragLeave = (event: DragEvent) => {
    // Moving between the canvas's own parts is not leaving it.
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setDragging(false);
  };

  /** Ahead of Excalidraw, which opens a dropped scene over the whole board. */
  const handleDrop = (event: DragEvent) => {
    const session = sessionRef.current;
    if (!session) return;
    const point = { clientX: event.clientX, clientY: event.clientY };
    const drag = getCanvasDrag(event.dataTransfer);
    const files = [...event.dataTransfer.files];
    setDragging(false);
    if (!drag && !hasDroppable(event.dataTransfer.types)) return;
    event.preventDefault();
    event.stopPropagation();

    if (drag) {
      void session.addItems(drag.kind, drag.ids, point);
      return;
    }
    // Bytes in hand beat fetching the link that came with them.
    const images = imageFiles(event.dataTransfer);
    const json = files.find(isJson);
    const source = resolveTransfer(event.dataTransfer);
    if (images.length > 0) void session.addImages(images, point);
    else if (json) void openImportFile(json);
    else if (source?.kind === "url")
      void session.addImageUrl(source.url, point);
    else toast.error("Only images can be dropped on a canvas.");
  };

  return (
    <div
      ref={rootRef}
      className="moodmark-canvas absolute inset-0"
      data-interacting={interactiveId || undefined}
      data-mac={isMac || undefined}
      data-native-ui={nativeUi || undefined}
      data-item-selected={itemSelected || undefined}
      onDoubleClickCapture={handleDoubleClick}
      onKeyDownCapture={handleKeyDown}
      onDragOverCapture={handleDragOver}
      onDragLeave={handleDragLeave}
      onDropCapture={handleDrop}
    >
      {/* Clicking beside a site that is being used leaves it. */}
      <div
        className="absolute inset-0 overflow-hidden"
        onPointerDown={() => sessionRef.current?.stopInteracting()}
      >
        <div
          ref={setSitesLayer}
          className="absolute top-0 left-0 size-0 origin-top-left"
          onPointerDown={(event) => event.stopPropagation()}
        >
          {items.map((item) => (
            <CanvasItem key={item.id} item={item} underlay={underlay} />
          ))}
        </div>
      </div>
      <div
        className="absolute inset-0"
        style={{ pointerEvents: interactiveId ? "none" : undefined }}
      >
        <Excalidraw
          excalidrawAPI={setApi}
          initialData={{
            elements: scene.elements,
            files: Object.fromEntries(
              scene.files.map((file) => [file.id, file]),
            ),
            appState: {
              // The board's color and the sites are painted beneath.
              viewBackgroundColor: "transparent",
              gridModeEnabled: scene.gridMode,
              ...(scene.view && {
                scrollX: scene.view.scrollX,
                scrollY: scene.view.scrollY,
                zoom: { value: scene.view.zoom },
              }),
            } as ExcalidrawInitialAppState,
            scrollToContent: !scene.view && scene.elements.length > 0,
          }}
          theme={dark ? "dark" : "light"}
          UIOptions={UI_OPTIONS}
          viewModeEnabled={false}
          zenModeEnabled={false}
          validateEmbeddable={validateEmbeddable}
          renderEmbeddable={renderEmbeddable}
          onPaste={handleExcalidrawPaste}
          aiEnabled={false}
          onChange={(elements, appState, files) =>
            sessionRef.current?.handleChange(elements, appState, files)
          }
          onScrollChange={(scrollX, scrollY, zoom) =>
            sessionRef.current?.handleView(scrollX, scrollY, zoom.value)
          }
        />
      </div>
      <SiteLinks items={items} underlay={underlay} />
      {dragging && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-2 z-20 rounded-2xl border-2 border-dashed border-[#F76F53]/70"
        />
      )}
      {interactiveId && !usingPlayer && (
        <Button
          data-canvas-exit
          className="absolute top-5 left-1/2 z-50 h-9 -translate-x-1/2 bg-[#F76F53] px-3 text-sm text-black shadow-lg hover:bg-[#F76F53]/85 dark:bg-[#F76F53] dark:text-black dark:hover:bg-[#F76F53]/85"
          onClick={() => sessionRef.current?.stopInteracting()}
        >
          <LogOut data-icon="inline-start" />
          Exit site
        </Button>
      )}
    </div>
  );
};

type ExcalidrawInitialAppState = NonNullable<
  Awaited<
    Exclude<
      React.ComponentProps<typeof Excalidraw>["initialData"],
      (() => unknown) | undefined
    >
  >
>["appState"];
