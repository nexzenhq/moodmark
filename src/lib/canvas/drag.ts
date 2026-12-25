/** What the tray puts on a drag: only ids, resolved again on drop. */
const DRAG_TYPE = "application/x-moodmark-canvas";

export type CanvasDrag = { kind: "site" | "media"; ids: string[] };

export const setCanvasDrag = (data: DataTransfer, drag: CanvasDrag) => {
  data.setData(DRAG_TYPE, JSON.stringify(drag));
  data.effectAllowed = "copy";
};

export const hasCanvasDrag = (data: DataTransfer | null) =>
  data?.types.includes(DRAG_TYPE) ?? false;

export const getCanvasDrag = (data: DataTransfer): CanvasDrag | null => {
  try {
    const drag = JSON.parse(data.getData(DRAG_TYPE)) as Partial<CanvasDrag>;
    if (drag.kind !== "site" && drag.kind !== "media") return null;
    if (!Array.isArray(drag.ids)) return null;
    return {
      kind: drag.kind,
      ids: drag.ids.filter((id) => typeof id === "string"),
    };
  } catch {
    return null;
  }
};
