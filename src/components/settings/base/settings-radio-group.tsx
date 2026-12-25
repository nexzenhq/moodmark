import * as React from "react";
import { motion } from "motion/react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

function SettingsRadioGroup({
  className,
  value,
  defaultValue,
  onValueChange,
  children,
  inset = false,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root> & {
  inset?: boolean;
}) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = React.useState({ x: 0, width: 0 });

  const syncIndicator = React.useCallback(() => {
    const root = rootRef.current;
    if (!root) return;

    const active = root.querySelector<HTMLElement>(
      '[data-slot="settings-radio-group-item"][data-state="checked"]',
    );
    if (!active) return;

    const paddingRight = Number.parseFloat(getComputedStyle(root).paddingRight);
    const isLast = active.nextElementSibling == null;
    const x = active.offsetLeft;
    const width = isLast
      ? root.clientWidth - paddingRight - x
      : active.offsetWidth;

    setIndicator((prev) =>
      prev.x === x && prev.width === width ? prev : { x, width },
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
      '[data-slot="settings-radio-group-item"]',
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
      data-slot="settings-radio-group"
      orientation="horizontal"
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        onValueChange?.(next);
        requestAnimationFrame(syncIndicator);
      }}
      className={cn(
        "group/settings-radio-group relative isolate flex h-[42px] w-full items-stretch overflow-hidden rounded-xl bg-[rgb(5_5_5/75%)] backdrop-blur-sm dark:bg-[rgb(5_5_5/50%)]",
        inset && "p-1",
        className,
      )}
      {...props}
    >
      <motion.span
        aria-hidden
        initial={false}
        animate={{ x: indicator.x, width: indicator.width }}
        transition={{ type: "spring", bounce: 0.18, duration: 0.38 }}
        className={cn(
          "pointer-events-none absolute left-0 -z-10 bg-[rgb(247_111_83/25%)] group-has-[[data-state=checked]:hover]/settings-radio-group:bg-[rgb(247_111_83/30%)]",
          inset ? "top-1 bottom-1 rounded-lg" : "inset-y-0 rounded-[inherit]",
        )}
      />
      {children}
    </RadioGroupPrimitive.Root>
  );
}

function SettingsRadioGroupItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="settings-radio-group-item"
      className={cn(
        "backdr relative z-10 inline-flex h-full min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-base leading-none font-normal whitespace-nowrap text-[#d1cfc0] transition-colors outline-none select-none not-data-checked:hover:bg-black/15 focus-visible:ring-2 focus-visible:ring-[#d1cfc0]/35 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 data-checked:text-[#f76f53] [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
    </RadioGroupPrimitive.Item>
  );
}

export { SettingsRadioGroup, SettingsRadioGroupItem };
