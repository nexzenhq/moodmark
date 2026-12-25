import * as React from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { Slider as SliderPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

const rulerSpring = {
  stiffness: 420,
  damping: 38,
  mass: 0.55,
};

const toPercent = (value: number, min: number, max: number) =>
  max === min ? 0 : ((value - min) / (max - min)) * 100;

type RulerSliderProps = Omit<
  React.ComponentProps<typeof SliderPrimitive.Root>,
  "orientation"
> & {
  /** Gaps between ticks; there is one more tick than this. */
  ticks?: number;
  /** Every nth tick is taller. */
  majorEvery?: number;
};

const Ticks = ({
  ticks,
  majorEvery,
  className,
  style,
}: {
  ticks: number;
  majorEvery: number;
  className?: string;
  style?: React.ComponentProps<typeof motion.div>["style"];
}) => (
  <motion.div
    aria-hidden
    className={cn(
      "pointer-events-none absolute inset-0 flex items-center justify-between",
      className,
    )}
    style={style}
  >
    {Array.from({ length: ticks + 1 }, (_, index) => (
      <span
        key={index}
        className={cn(
          "w-px shrink-0 rounded-full bg-current",
          index % majorEvery === 0 ? "h-3" : "h-2",
        )}
      />
    ))}
  </motion.div>
);

/**
 * A single-value slider drawn as a ruler: ticks up to the value are bright,
 * the rest dim, and a thumb line marks the value. Its look follows the value
 * on a spring, so jumps (a click, a key, a change from outside) glide.
 * Colours come from `currentColor`; the thumb uses `--ruler-thumb`.
 */
function RulerSlider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ticks = 20,
  majorEvery = 5,
  onValueChange,
  "aria-label": ariaLabel,
  ...props
}: RulerSliderProps) {
  const isControlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = React.useState<number[]>(
    () => defaultValue ?? [min],
  );
  const current = (isControlled ? value : uncontrolled)[0] ?? min;
  const percent = toPercent(current, min, max);

  const smoothPercent = useSpring(percent, rulerSpring);
  const clipPath = useTransform(
    smoothPercent,
    (position) => `inset(0 ${100 - position}% 0 0)`,
  );
  const thumbLeft = useTransform(smoothPercent, (position) => `${position}%`);

  // Hands the new value to the spring, an animation outside React.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- drives a motion spring, which lives outside React
  React.useEffect(() => {
    smoothPercent.set(percent);
  }, [percent, smoothPercent]);

  const handleValueChange = (next: number[]) => {
    if (!isControlled) setUncontrolled(next);
    onValueChange?.(next);
  };

  return (
    <SliderPrimitive.Root
      data-slot="ruler-slider"
      {...props}
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      orientation="horizontal"
      onValueChange={handleValueChange}
      className={cn(
        "relative flex h-6 w-40 cursor-pointer touch-none items-center select-none [--ruler-thumb:var(--color-primary)] data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
    >
      <SliderPrimitive.Track
        data-slot="ruler-slider-track"
        className="relative h-full grow"
      >
        <SliderPrimitive.Range className="absolute h-full opacity-0" />
        <Ticks ticks={ticks} majorEvery={majorEvery} className="opacity-30" />
        <Ticks ticks={ticks} majorEvery={majorEvery} style={{ clipPath }} />
        <motion.span
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-5 w-0.5 rounded-full bg-[var(--ruler-thumb)]"
          style={{ left: thumbLeft, x: "-50%", y: "-50%" }}
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="ruler-slider-thumb"
        className="block h-5 w-0.5 rounded-full opacity-0 outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current/50"
        aria-label={ariaLabel}
      />
    </SliderPrimitive.Root>
  );
}

export { RulerSlider };
