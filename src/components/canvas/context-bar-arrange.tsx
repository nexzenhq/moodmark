import {
	AlignCenterHorizontal,
	AlignCenterVertical,
	AlignEndHorizontal,
	AlignEndVertical,
	AlignHorizontalSpaceAround,
	AlignStartHorizontal,
	AlignStartVertical,
	AlignVerticalSpaceAround,
	ArrowDownToLine,
	ArrowUpToLine,
	ChevronDown,
	ChevronUp,
	Copy,
	Group,
	Layers,
	LayoutGrid,
	Trash2,
	Ungroup,
} from "lucide-react";
import { BarButton, BarPopover } from "@/components/canvas/bar-button";
import type { CanvasActionName } from "@/lib/canvas/bridge";
import type {
	CanvasController,
	CanvasSelection,
} from "@/lib/canvas/controller-types";

type ArrangeAction = {
	name: CanvasActionName;
	label: string;
	icon: typeof Copy;
};

const LAYERS: ArrangeAction[] = [
	{ name: "sendToBack", label: "Send to back", icon: ArrowDownToLine },
	{ name: "sendBackward", label: "Send backward", icon: ChevronDown },
	{ name: "bringForward", label: "Bring forward", icon: ChevronUp },
	{ name: "bringToFront", label: "Bring to front", icon: ArrowUpToLine },
];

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

/** What every selection can do: layer, align, group, copy, delete. */
export const ContextBarArrange = ({
	selection: { ids, grouped },
	controller,
}: ContextBarArrangeProps) => {
	const renderAction = ({ name, label, icon: Icon }: ArrangeAction) => (
		<BarButton key={name} label={label} onClick={() => controller.run(name)}>
			<Icon />
		</BarButton>
	);

	return (
		<>
			{ids.length > 1 && !grouped && (
				<BarPopover
					label="Align"
					trigger={<AlignStartVertical />}
					className="w-[232px]"
				>
					{ALIGNMENTS.map(renderAction)}
					{ids.length > 2 && DISTRIBUTIONS.map(renderAction)}
				</BarPopover>
			)}
			<BarPopover label="Layer" trigger={<Layers />}>
				{LAYERS.map(renderAction)}
			</BarPopover>
			{ids.length > 1 && (
				<>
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
			)}
			<BarButton
				label="Duplicate"
				onClick={() => controller.run("duplicateSelection")}
			>
				<Copy />
			</BarButton>
			<BarButton
				label="Remove from canvas"
				onClick={() => controller.run("deleteSelectedElements")}
			>
				<Trash2 />
			</BarButton>
		</>
	);
};
