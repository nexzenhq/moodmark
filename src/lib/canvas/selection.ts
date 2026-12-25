import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState } from "@excalidraw/excalidraw/types";
import type {
  CanvasSelection,
  CanvasStyle,
} from "@/lib/canvas/controller-types";
import { PLACEHOLDER_FILE_ID } from "@/lib/canvas/files";
import { toCanvasItem } from "@/lib/canvas/item-data";

const DRAWING_TOOLS = new Set([
  "rectangle",
  "diamond",
  "ellipse",
  "arrow",
  "line",
  "freedraw",
  "text",
]);

/** The selected elements, and the text inside the selected shapes. */
const getSelected = (
  elements: readonly ExcalidrawElement[],
  { selectedElementIds }: AppState,
) => {
  const selected = elements.filter(
    ({ id, isDeleted }) => !isDeleted && selectedElementIds[id],
  );
  const ids = new Set(selected.map(({ id }) => id));
  const labels = elements.filter(
    (element) =>
      element.type === "text" &&
      !element.isDeleted &&
      element.containerId &&
      ids.has(element.containerId) &&
      !ids.has(element.id),
  );
  return { selected, styled: [...selected, ...labels] };
};

export const describeSelection = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
): CanvasSelection => {
  const { selected, styled } = getSelected(elements, appState);
  const [first] = selected;
  const single = selected.length === 1 ? first : undefined;
  const item = single && toCanvasItem(single);
  const image = single?.type === "image" && !item ? single.fileId : null;
  const groupId = first?.groupIds.at(-1);
  return {
    ids: selected.map(({ id }) => id),
    types: [...new Set(styled.map(({ type }) => type))],
    grouped:
      selected.length > 1 &&
      groupId !== undefined &&
      selected.every(({ groupIds }) => groupIds.includes(groupId)),
    locked: selected.length > 0 && selected.every(({ locked }) => locked),
    ...(item ? { item } : {}),
    ...(image && image !== PLACEHOLDER_FILE_ID ? { imageFileId: image } : {}),
  };
};

type Linear = Extract<ExcalidrawElement, { type: "arrow" | "line" }>;

/** The first selected element of a type the style applies to. */
const firstOf = <T extends ExcalidrawElement>(
  elements: readonly ExcalidrawElement[],
  ...types: T["type"][]
) =>
  elements.find((element): element is T =>
    (types as string[]).includes(element.type),
  );

export const describeStyle = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
): CanvasStyle | null => {
  const { styled } = getSelected(elements, appState);
  const tool = appState.activeTool.type;
  const types =
    styled.length > 0
      ? [...new Set(styled.map(({ type }) => type))]
      : DRAWING_TOOLS.has(tool)
        ? [tool]
        : [];
  if (types.length === 0) return null;

  const drawn = styled.find(({ type }) => DRAWING_TOOLS.has(type)) ?? styled[0];
  const shape = styled.find(({ type }) => type !== "text") ?? drawn;
  const text = firstOf<Extract<ExcalidrawElement, { type: "text" }>>(
    styled,
    "text",
  );
  const linear = firstOf<Linear>(styled, "arrow", "line");
  const elbowed =
    linear !== undefined && "elbowed" in linear && linear.elbowed === true;
  return {
    types,
    strokeColor: drawn?.strokeColor ?? appState.currentItemStrokeColor,
    backgroundColor:
      shape?.backgroundColor ?? appState.currentItemBackgroundColor,
    fillStyle: shape?.fillStyle ?? appState.currentItemFillStyle,
    strokeWidth: shape?.strokeWidth ?? appState.currentItemStrokeWidth,
    strokeStyle: shape?.strokeStyle ?? appState.currentItemStrokeStyle,
    roughness: shape?.roughness ?? appState.currentItemRoughness,
    round: shape
      ? shape.roundness !== null
      : appState.currentItemRoundness === "round",
    opacity: styled[0]?.opacity ?? appState.currentItemOpacity,
    fontFamily: text?.fontFamily ?? appState.currentItemFontFamily,
    fontSize: text?.fontSize ?? appState.currentItemFontSize,
    textAlign: text?.textAlign ?? appState.currentItemTextAlign,
    arrowType: linear
      ? elbowed
        ? "elbow"
        : linear.roundness
          ? "round"
          : "sharp"
      : appState.currentItemArrowType,
    startArrowhead: linear
      ? linear.startArrowhead
      : appState.currentItemStartArrowhead,
    endArrowhead: linear
      ? linear.endArrowhead
      : appState.currentItemEndArrowhead,
  };
};
