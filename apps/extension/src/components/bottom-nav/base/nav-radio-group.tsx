import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";

function NavRadioGroup({
  className,
  value,
  defaultValue,
  onValueChange,
  children,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = React.useState({
    x: 0,
    width: 0,
    visible: true,
  });

  const syncIndicator = React.useCallback(() => {
    const root = rootRef.current;
    if (!root) return;

    const active = root.querySelector<HTMLElement>(
      '[data-slot="nav-radio-group-item"][data-state="checked"]',
    );
    // No item checked (the value is set elsewhere): fade the indicator out where it is.
    if (!active) {
      setIndicator((prev) =>
        prev.visible ? { ...prev, visible: false } : prev,
      );
      return;
    }

    // Layout offsets ignore ancestor transforms (e.g. bottom-nav enter animation).
    const isLast = active.nextElementSibling == null;
    const x = active.offsetLeft;
    const width = isLast ? root.clientWidth - x : active.offsetWidth;

    setIndicator((prev) =>
      prev.visible && prev.x === x && prev.width === width
        ? prev
        : { x, width, visible: true },
    );
  }, []);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- measures the DOM after every render to place the indicator before paint
  React.useLayoutEffect(() => {
    syncIndicator();
  });

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- observes item size and DOM changes to keep the indicator in place
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const resizeObserver = new ResizeObserver(syncIndicator);
    resizeObserver.observe(root);
    for (const item of root.querySelectorAll<HTMLElement>(
      '[data-slot="nav-radio-group-item"]',
    )) {
      resizeObserver.observe(item);
    }

    const mutationObserver = new MutationObserver(syncIndicator);
    mutationObserver.observe(root, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-state"],
    });

    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(syncIndicator);
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [syncIndicator]);

  return (
    <RadioGroupPrimitive.Root
      ref={rootRef}
      data-slot="nav-radio-group"
      orientation="horizontal"
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        onValueChange?.(next);
        requestAnimationFrame(syncIndicator);
      }}
      className={cn(
        "group/nav-radio-group relative isolate flex h-full items-stretch overflow-hidden rounded-[8px] bg-[#050505]/45",
        className,
      )}
      {...props}
    >
      <motion.span
        aria-hidden
        initial={false}
        animate={{
          x: indicator.x,
          width: indicator.width,
          opacity: indicator.visible ? 1 : 0,
        }}
        transition={{ type: "spring", bounce: 0.18, duration: 0.38 }}
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-[6px] bg-[#FF8B73]/30 group-has-[[data-state=checked]:hover]/nav-radio-group:bg-[#FF8B73]/35"
      />
      {children}
    </RadioGroupPrimitive.Root>
  );
}

function NavRadioGroupItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="nav-radio-group-item"
      className={cn(
        "relative z-10 inline-flex h-full min-w-0 flex-1 items-center justify-center rounded-[6px] px-2 text-xs/relaxed font-semibold whitespace-nowrap text-[#D1CFC0] transition-colors outline-none select-none not-data-checked:hover:bg-[#050505]/60 focus-visible:bg-[#050505]/60 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 data-checked:text-[#F76F53] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      {children}
    </RadioGroupPrimitive.Item>
  );
}

export { NavRadioGroup, NavRadioGroupItem };
