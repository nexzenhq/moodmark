import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import {
  ALargeSmall,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ImagePlus,
  SlidersHorizontal,
  Spline,
  Type,
} from "lucide-react";
import { BarButton, BarPopover } from "@/components/canvas/bar-button";
import { useTheme } from "@/hooks/use-theme";
import { Slider } from "@/components/ui/slider";
import type { CanvasActionName } from "@/lib/canvas/bridge";
import type {
  CanvasController,
  CanvasStyle,
} from "@/lib/canvas/controller-types";
import { cn } from "@/lib/utils";

const STROKE_COLORS = [
  ["#1e1e1e", "Black"],
  ["#e03131", "Red"],
  ["#2f9e44", "Green"],
  ["#1971c2", "Blue"],
  ["#f08c00", "Orange"],
  ["#9c36b5", "Purple"],
  ["#f76f53", "Moodmark"],
  ["#868e96", "Gray"],
] as const;

const FILL_COLORS = [
  ["transparent", "None"],
  ["#ffc9c9", "Red"],
  ["#b2f2bb", "Green"],
  ["#a5d8ff", "Blue"],
  ["#ffec99", "Yellow"],
  ["#eebefa", "Purple"],
  ["#ffd8cf", "Moodmark"],
  ["#e9ecef", "Gray"],
] as const;

/** Excalidraw's font ids. */
const FONTS = [
  [5, "Hand-drawn"],
  [6, "Normal"],
  [8, "Code"],
  [7, "Display"],
] as const;

const FONT_SIZES = [
  [16, "S"],
  [20, "M"],
  [28, "L"],
  [36, "XL"],
] as const;

const STROKE_WIDTHS = [
  [1, "Thin"],
  [2, "Bold"],
  [4, "Extra bold"],
] as const;
const STROKE_STYLES = [
  ["solid", "Solid"],
  ["dashed", "Dashed"],
  ["dotted", "Dotted"],
] as const;
const ROUGHNESS = [
  [0, "Clean"],
  [1, "Sketchy"],
  [2, "Very sketchy"],
] as const;
const FILL_STYLES = [
  ["solid", "Solid"],
  ["hachure", "Hachure"],
  ["cross-hatch", "Cross"],
] as const;
const EDGES = [
  ["sharp", "Sharp"],
  ["round", "Round"],
] as const;
const ARROW_TYPES = [
  ["sharp", "Straight"],
  ["round", "Curved"],
  ["elbow", "Elbow"],
] as const;
const ARROWHEADS = [
  [null, "None"],
  ["arrow", "Arrow"],
  ["triangle", "Triangle"],
  ["dot", "Dot"],
  ["bar", "Bar"],
] as const;
const ALIGNMENTS = [
  ["left", "Align text left", AlignLeft],
  ["center", "Center text", AlignCenter],
  ["right", "Align text right", AlignRight],
] as const;

/** Which kinds of element each style applies to, as Excalidraw has it. */
const STROKED = [
  "rectangle",
  "diamond",
  "ellipse",
  "arrow",
  "line",
  "freedraw",
  "text",
];
const FILLED = ["rectangle", "diamond", "ellipse", "line", "freedraw"];
const OUTLINED = ["rectangle", "diamond", "ellipse", "arrow", "line"];
const ROUNDABLE = ["rectangle", "diamond", "line", "image"];

type ContextBarStyleProps = {
  style: CanvasStyle;
  imageFileId?: string;
  controller: CanvasController;
};

/** Style of the selection, or of what the active tool will draw. */
export const ContextBarStyle = ({
  style,
  imageFileId,
  controller,
}: ContextBarStyleProps) => {
  const applies = (types: readonly string[]) =>
    style.types.some((type) => types.includes(type));
  const run = (name: CanvasActionName) => (value: unknown) =>
    controller.run(name, value);
  const filled = applies(FILLED) && style.backgroundColor !== "transparent";
  const isArrow = applies(["arrow"]);

  return (
    <>
      {imageFileId && (
        <BarButton
          label="Save to Images & Videos"
          onClick={() => void controller.saveImageToMedia(imageFileId)}
        >
          <ImagePlus />
          Save to Media
        </BarButton>
      )}
      {applies(STROKED) && (
        <ColorPopover
          label="Stroke color"
          colors={STROKE_COLORS}
          value={style.strokeColor}
          onChange={(color) =>
            controller.run("changeStrokeColor", {
              currentItemStrokeColor: color,
            })
          }
        />
      )}
      {applies(FILLED) && (
        <ColorPopover
          label="Fill color"
          colors={FILL_COLORS}
          value={style.backgroundColor}
          filled
          onChange={(color) =>
            controller.run("changeBackgroundColor", {
              currentItemBackgroundColor: color,
            })
          }
        />
      )}
      {applies(["text"]) && (
        <>
          <BarPopover label="Font" trigger={<Type />} className="w-[220px]">
            <Choices
              options={FONTS}
              value={style.fontFamily}
              onChange={(font) =>
                controller.run("changeFontFamily", {
                  currentItemFontFamily: font,
                })
              }
            />
          </BarPopover>
          <BarPopover label="Text size" trigger={<ALargeSmall />}>
            <Choices
              options={FONT_SIZES}
              value={style.fontSize}
              onChange={run("changeFontSize")}
            />
          </BarPopover>
          {ALIGNMENTS.map(([value, label, Icon]) => (
            <BarButton
              key={value}
              label={label}
              active={style.textAlign === value}
              onClick={() => controller.run("changeTextAlign", value)}
            >
              <Icon />
            </BarButton>
          ))}
        </>
      )}
      {isArrow && (
        <BarPopover label="Arrow" trigger={<Spline />} className="w-[280px]">
          <Field label="Type">
            <Choices
              options={ARROW_TYPES}
              value={style.arrowType}
              onChange={run("changeArrowType")}
            />
          </Field>
          <Field label="Start">
            <Choices
              options={ARROWHEADS}
              value={style.startArrowhead}
              onChange={(type) =>
                controller.run("changeArrowhead", { position: "start", type })
              }
            />
          </Field>
          <Field label="End">
            <Choices
              options={ARROWHEADS}
              value={style.endArrowhead}
              onChange={(type) =>
                controller.run("changeArrowhead", { position: "end", type })
              }
            />
          </Field>
        </BarPopover>
      )}
      <BarPopover
        label="More styles"
        trigger={<SlidersHorizontal />}
        className="w-[280px]"
      >
        {filled && (
          <Field label="Fill">
            <Choices
              options={FILL_STYLES}
              value={style.fillStyle}
              onChange={run("changeFillStyle")}
            />
          </Field>
        )}
        {applies([...OUTLINED, "freedraw"]) && (
          <Field label="Width">
            <Choices
              options={STROKE_WIDTHS}
              value={style.strokeWidth}
              onChange={run("changeStrokeWidth")}
            />
          </Field>
        )}
        {applies(OUTLINED) && (
          <>
            <Field label="Line">
              <Choices
                options={STROKE_STYLES}
                value={style.strokeStyle}
                onChange={run("changeStrokeStyle")}
              />
            </Field>
            <Field label="Look">
              <Choices
                options={ROUGHNESS}
                value={style.roughness}
                onChange={run("changeSloppiness")}
              />
            </Field>
          </>
        )}
        {applies(ROUNDABLE) && (
          <Field label="Edges">
            <Choices
              options={EDGES}
              value={style.round ? "round" : "sharp"}
              onChange={run("changeRoundness")}
            />
          </Field>
        )}
        <Field label="Opacity">
          <Slider
            // One undo step per drag: applied once the thumb is let go.
            key={style.opacity}
            min={0}
            max={100}
            step={5}
            defaultValue={[style.opacity]}
            aria-label="Opacity"
            onValueCommit={([opacity]) =>
              controller.run("changeOpacity", opacity)
            }
          />
        </Field>
      </BarPopover>
    </>
  );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex w-full items-center gap-2 text-xs">
    <span className="w-12 shrink-0 text-[#D1CFC0]/60">{label}</span>
    <div className="flex min-w-0 flex-1 flex-wrap gap-1">{children}</div>
  </div>
);

type ChoicesProps<T extends string | number | null> = {
  options: readonly (readonly [T, string])[];
  value: unknown;
  onChange: (value: T) => void;
};

const Choices = <T extends string | number | null>({
  options,
  value,
  onChange,
}: ChoicesProps<T>) => (
  <>
    {options.map(([option, label]) => (
      <BarButton
        key={label}
        label={label}
        active={option === value}
        onClick={() => onChange(option)}
        className="h-7"
      >
        {label}
      </BarButton>
    ))}
  </>
);

type ColorPopoverProps = {
  label: string;
  colors: readonly (readonly [string, string])[];
  value: string;
  filled?: boolean;
  onChange: (color: string) => void;
};

/** Excalidraw inverts colors in dark mode, so the swatches do too. */
const Swatch = ({ color, filled }: { color: string; filled?: boolean }) => {
  const { dark } = useTheme();
  return (
    <span
      aria-hidden
      className={cn(
        "size-4 rounded-full border border-white/25",
        filled ? "rounded-[4px]" : "ring-1 ring-black/30",
        color === "transparent" &&
          "bg-[linear-gradient(45deg,transparent_45%,#e03131_45%,#e03131_55%,transparent_55%)]",
        dark && "hue-rotate-180 invert-[0.93]",
      )}
      style={color === "transparent" ? undefined : { backgroundColor: color }}
    />
  );
};

/** A color input that reports once, when its picker is done. */
const ColorInput = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) => {
  const handleChange = useEffectEvent(onChange);
  const inputRef = useRef<HTMLInputElement>(null);
  // React's `onChange` is the input event, fired for every color passed over.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- the native change event fires once on picker close, unlike React's onChange
  useEffect(() => {
    const input = inputRef.current;
    const listener = () => input && handleChange(input.value);
    input?.addEventListener("change", listener);
    return () => input?.removeEventListener("change", listener);
  }, []);
  return (
    <input
      ref={inputRef}
      type="color"
      defaultValue={toColorInput(value)}
      className="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
    />
  );
};

const toColorInput = (color: string) =>
  /^#[0-9a-f]{6}$/i.test(color) ? color : "#000000";

const ColorPopover = ({
  label,
  colors,
  value,
  filled,
  onChange,
}: ColorPopoverProps) => (
  <BarPopover
    label={label}
    trigger={<Swatch color={value} filled={filled} />}
    className="w-[164px]"
  >
    {colors.map(([color, name]) => (
      <BarButton
        key={color}
        label={name}
        active={color === value}
        onClick={() => onChange(color)}
        className="size-8"
      >
        <Swatch color={color} filled={filled} />
      </BarButton>
    ))}
    <label className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-[8px] px-2 text-xs hover:bg-[#050505]/30">
      <ColorInput key={value} value={value} onChange={onChange} />
      Custom color
    </label>
  </BarPopover>
);
