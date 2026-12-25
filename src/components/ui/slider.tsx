import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion, useSpring, useTransform } from "motion/react";
import { Slider as SliderPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

const sliderVariants = cva(
  "relative flex h-[42px] w-full cursor-grab touch-none items-center select-none active:cursor-grabbing data-disabled:cursor-not-allowed data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-[42px] data-vertical:flex-col",
  {
    variants: {
      variant: {
        primary:
          "[--slider-fill:rgb(247_111_83/25%)] [--slider-label-fill:#f76f53] [--slider-label-track:#f76f53] [--slider-thumb:#f76f53] [--slider-track:rgb(5_5_5/75%)] dark:[--slider-track:rgb(5_5_5/50%)]",
        secondary:
          "[--slider-fill:rgb(31_31_31/50%)] [--slider-label-fill:#d1cfc0] [--slider-label-track:#d1cfc0] [--slider-thumb:#d1cfc0] [--slider-track:rgb(31_31_31/55%)] dark:[--slider-fill:rgb(209_207_192/20%)] dark:[--slider-track:rgb(209_207_192/15%)]",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  },
);

type SliderContextValue = {
  values: number[];
};

const SliderContext = React.createContext<SliderContextValue | null>(null);

const useSliderContext = () => {
  const context = React.useContext(SliderContext);
  if (!context) {
    throw new Error("SliderLabel and SliderValue must be used within Slider");
  }
  return context;
};

const toPercent = (value: number, min: number, max: number) => {
  if (max === min) return 0;
  return ((value - min) / (max - min)) * 100;
};

const sliderSpring = {
  stiffness: 420,
  damping: 38,
  mass: 0.55,
};

function SmoothRange({
  start,
  end,
  orientation,
}: {
  start: number;
  end: number;
  orientation: "horizontal" | "vertical";
}) {
  const smoothStart = useSpring(start, sliderSpring);
  const smoothEnd = useSpring(end, sliderSpring);
  const startPosition = useTransform(smoothStart, (position) => `${position}%`);
  const endPosition = useTransform(
    smoothEnd,
    (position) => `${100 - position}%`,
  );

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- drives motion springs, which live outside React
  React.useEffect(() => {
    smoothStart.set(start);
    smoothEnd.set(end);
  }, [end, smoothEnd, smoothStart, start]);

  return (
    <motion.div
      aria-hidden
      className={cn(
        "pointer-events-none absolute bg-[var(--slider-fill)]",
        orientation === "vertical" ? "rounded-t-[12px]" : "rounded-r-[12px]",
      )}
      style={
        orientation === "vertical"
          ? {
              insetInline: 0,
              top: endPosition,
              bottom: startPosition,
            }
          : {
              insetBlock: 0,
              right: endPosition,
              left: startPosition,
            }
      }
    />
  );
}

function SmoothThumb({
  position,
  orientation,
}: {
  position: number;
  orientation: "horizontal" | "vertical";
}) {
  const smoothPosition = useSpring(position, sliderSpring);
  const offset = useTransform(
    smoothPosition,
    (value) => `max(2px, calc(${value}% - 12px))`,
  );

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- drives a motion spring, which lives outside React
  React.useEffect(() => {
    smoothPosition.set(position);
  }, [position, smoothPosition]);

  return (
    <motion.span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 block rounded-full bg-[var(--slider-thumb)]",
        orientation === "vertical"
          ? "h-1 w-4 translate-y-1/2"
          : "h-4 w-1 -translate-x-1/2",
      )}
      style={orientation === "vertical" ? { bottom: offset } : { left: offset }}
    />
  );
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  orientation = "horizontal",
  variant = "primary",
  children,
  // Radix types this callback as a method, but it never uses `this`.
  // oxlint-disable-next-line typescript/unbound-method
  onValueChange,
  style,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> &
  VariantProps<typeof sliderVariants>) {
  const isControlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = React.useState<number[]>(() =>
    Array.isArray(defaultValue) ? defaultValue : [min, max],
  );
  const values = isControlled ? value : uncontrolled;

  const thumbs = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max],
  );

  const handleValueChange = (next: number[]) => {
    if (!isControlled) setUncontrolled(next);
    onValueChange?.(next);
  };

  const sorted = [...values].sort((a, b) => a - b);
  const start = sorted.length > 1 ? toPercent(sorted[0] ?? min, min, max) : 0;
  const end = toPercent(sorted[sorted.length - 1] ?? min, min, max);
  const hasChrome = React.Children.count(children) > 0;
  const clipPath =
    orientation === "vertical"
      ? "inset(calc(100% - var(--slider-end)) 0 var(--slider-start) 0)"
      : "inset(0 calc(100% - var(--slider-end)) 0 var(--slider-start))";

  const renderChrome = (clip: boolean) => (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-between py-0 pr-6 pl-3 text-base leading-[19px] font-normal",
        orientation === "vertical" && "flex-col px-0 py-3",
      )}
      style={{
        color: clip ? "var(--slider-label-fill)" : "var(--slider-label-track)",
        ...(clip ? { clipPath } : {}),
      }}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child) ? React.cloneElement(child) : child,
      )}
    </div>
  );

  return (
    <SliderContext.Provider value={{ values }}>
      <SliderPrimitive.Root
        data-slot="slider"
        data-variant={variant}
        {...props}
        defaultValue={defaultValue}
        value={value}
        min={min}
        max={max}
        orientation={orientation}
        onValueChange={handleValueChange}
        className={cn(sliderVariants({ variant }), className)}
        style={
          {
            ...style,
            "--slider-start": `${start}%`,
            "--slider-end": `${end}%`,
          } as React.CSSProperties
        }
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative h-full w-full grow overflow-hidden rounded-xl bg-[var(--slider-track)] backdrop-blur-sm data-vertical:h-full data-vertical:w-full"
        >
          <SliderPrimitive.Range
            data-slot="slider-range"
            className="absolute opacity-0 select-none data-horizontal:h-full data-vertical:w-full"
          />
          <SmoothRange start={start} end={end} orientation={orientation} />
          {hasChrome ? (
            <>
              {renderChrome(false)}
              {renderChrome(true)}
            </>
          ) : null}
        </SliderPrimitive.Track>
        {values.map((entry, index) => (
          <SmoothThumb
            key={index}
            position={toPercent(entry, min, max)}
            orientation={orientation}
          />
        ))}
        {Array.from({ length: thumbs.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            className="relative block shrink-0 opacity-0 select-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-hidden disabled:pointer-events-none data-horizontal:h-4 data-horizontal:w-1 data-vertical:h-1 data-vertical:w-4"
          />
        ))}
      </SliderPrimitive.Root>
    </SliderContext.Provider>
  );
}

function SliderLabel({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="slider-label"
      className={cn("min-w-0 truncate font-sans", className)}
      {...props}
    />
  );
}

function SliderValue({
  className,
  suffix = "",
  children,
  ...props
}: React.ComponentProps<"span"> & {
  suffix?: string;
}) {
  const { values } = useSliderContext();
  const readout =
    children ?? values.map((entry) => `${entry}${suffix}`).join(" / ");

  return (
    <span
      data-slot="slider-value"
      className={cn(
        "ml-auto shrink-0 font-sans font-medium text-[#d1cfc0] tabular-nums",
        className,
      )}
      {...props}
    >
      {readout}
    </span>
  );
}

export { Slider, SliderLabel, SliderValue, sliderVariants };
