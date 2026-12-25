import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Group,
  LayoutGrid,
  Ungroup,
} from "lucide-react";
import {
  BarButton,
  BarDivider,
  BarPopover,
} from "@/components/canvas/bar-button";
import type { CanvasActionName } from "@/lib/canvas/bridge";
import type {
  CanvasController,
  CanvasSelection,
} from "@/lib/canvas/controller-types";

type ArrangeAction = {
  name: CanvasActionName;
  label: string;
  icon: typeof Group;
};

const ALIGNMENTS: ArrangeAction[] = [
  { name: "alignLeft", label: "Align left", icon: AlignStartVertical },
  {
    name: "alignHorizontallyCentered",
    label: "Center horizontally",
    icon: AlignCenterVertical,
  },
  { name: "alignRight", label: "Align right", icon: AlignEndVertical },
  { name: "alignTop", label: "Align top", icon: AlignStartHorizontal },
  {
    name: "alignVerticallyCentered",
    label: "Center vertically",
    icon: AlignCenterHorizontal,
  },
  { name: "alignBottom", label: "Align bottom", icon: AlignEndHorizontal },
];

const DISTRIBUTIONS: ArrangeAction[] = [
  {
    name: "distributeHorizontally",
    label: "Space evenly across",
    icon: AlignHorizontalSpaceAround,
  },
  {
    name: "distributeVertically",
    label: "Space evenly down",
    icon: AlignVerticalSpaceAround,
  },
];

type ContextBarArrangeProps = {
  selection: CanvasSelection;
  controller: CanvasController;
};

/** What several things selected can do together: align, group, tidy up. */
export const ContextBarArrange = ({
  selection: { ids, grouped },
  controller,
}: ContextBarArrangeProps) => {
  if (ids.length < 2) return null;

  const renderAction = ({ name, label, icon: Icon }: ArrangeAction) => (
    <BarButton key={name} label={label} onClick={() => controller.run(name)}>
      <Icon />
    </BarButton>
  );

  return (
    <>
      <BarDivider />
      {!grouped && (
        <BarPopover
          label="Align"
          trigger={<AlignStartVertical />}
          className="w-[232px]"
        >
          {ALIGNMENTS.map(renderAction)}
          {ids.length > 2 && DISTRIBUTIONS.map(renderAction)}
        </BarPopover>
      )}
      <BarButton
        label={grouped ? "Ungroup" : "Group"}
        onClick={() => controller.run(grouped ? "ungroup" : "group")}
      >
        {grouped ? <Ungroup /> : <Group />}
      </BarButton>
      <BarButton label="Tidy up" onClick={controller.organize}>
        <LayoutGrid />
      </BarButton>
    </>
  );
};
