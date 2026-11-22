import {
	useRef,
	useState,
	type PointerEvent,
	type ReactNode,
	type WheelEvent,
} from "react";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MIN_SCALE = 1;
const MAX_SCALE = 6;
const STEP = 1.25;
const DOUBLE_CLICK_SCALE = 2;

type Offset = { x: number; y: number };

const clampScale = (scale: number) =>
	Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/**
 * Zooms its content inside its own frame: buttons, the scroll wheel, or a
 * double-click; drag to pan once zoomed. The frame keeps its size, so the
 * rest of the layout never moves.
 */
export const Zoomable = ({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) => {
	const [scale, setScale] = useState(MIN_SCALE);
	const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
	const dragRef = useRef<{ x: number; y: number; start: Offset } | null>(null);
	const [dragging, setDragging] = useState(false);
	const zoomed = scale > MIN_SCALE;

	const zoomTo = (next: number) => {
		const clamped = clampScale(next);
		setScale(clamped);
		// Back at fit size, nothing is off screen to pan to.
		if (clamped === MIN_SCALE) setOffset({ x: 0, y: 0 });
		else
			setOffset((current) => ({
				x: (current.x * clamped) / scale,
				y: (current.y * clamped) / scale,
			}));
	};

	const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
		zoomTo(scale * (event.deltaY < 0 ? STEP : 1 / STEP));
	};

	const handleDoubleClick = () =>
		zoomTo(zoomed ? MIN_SCALE : DOUBLE_CLICK_SCALE);

	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (!zoomed || event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		dragRef.current = { x: event.clientX, y: event.clientY, start: offset };
		setDragging(true);
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		if (!drag) return;
		setOffset({
			x: drag.start.x + event.clientX - drag.x,
			y: drag.start.y + event.clientY - drag.y,
		});
	};

	const handlePointerUp = () => {
		dragRef.current = null;
		setDragging(false);
	};

	return (
		<div className="flex flex-col items-center gap-3">
			<div
				className={cn(
					"relative overflow-hidden rounded-xl select-none",
					zoomed && "cursor-grab active:cursor-grabbing",
					className,
				)}
				onWheel={handleWheel}
				onDoubleClick={handleDoubleClick}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerUp}
			>
				<div
					className={cn(
						"origin-center",
						// Follow the pointer exactly while dragging.
						!dragging && "transition-transform duration-150",
					)}
					style={{
						transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
					}}
				>
					{children}
				</div>
			</div>
			<div className="flex items-center gap-1 rounded-xl bg-black/60 p-1 text-white backdrop-blur-sm">
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label="Zoom out"
					disabled={!zoomed}
					onClick={() => zoomTo(scale / STEP)}
				>
					<ZoomOut />
				</Button>
				<button
					type="button"
					title="Reset zoom"
					onClick={() => zoomTo(MIN_SCALE)}
					className="w-12 text-center text-xs font-medium tabular-nums"
				>
					{Math.round(scale * 100)}%
				</button>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label="Zoom in"
					disabled={scale >= MAX_SCALE}
					onClick={() => zoomTo(scale * STEP)}
				>
					<ZoomIn />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label="Fit"
					disabled={!zoomed}
					onClick={() => zoomTo(MIN_SCALE)}
				>
					<Maximize2 />
				</Button>
			</div>
		</div>
	);
};
