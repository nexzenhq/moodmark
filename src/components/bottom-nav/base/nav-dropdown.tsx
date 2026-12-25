import * as React from "react";
import { motion } from "motion/react";
import {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Noise } from "./noise";

const navDropdownContentClassName =
  "dark w-fit rounded-[12px] border bg-[#1F1F1F]/80 p-2.5 text-[#D1CFC0] shadow-[0_16px_40px_rgba(0,0,0,0.22)] ring-0 backdrop-blur-[32px] before:hidden dark:bg-[#1F1F1F]/75 **:data-[slot$=-item]:focus:bg-[#D1CFC0]/12 **:data-[slot$=-item]:data-highlighted:bg-[#D1CFC0]/12 **:data-[slot$=-separator]:bg-[#D1CFC0]/18 **:data-[slot$=-trigger]:focus:bg-[#D1CFC0]/12 **:data-[slot$=-trigger]:aria-expanded:bg-[#D1CFC0]/12! border-[#363636]";

const navDropdownItemClassName =
  "h-8 rounded-[7px] px-2.5 py-0 text-[15px] font-medium text-[#D1CFC0] focus:bg-[#D1CFC0]/12 focus:text-[#D1CFC0] focus:**:text-[#D1CFC0] not-data-[variant=destructive]:focus:**:text-[#D1CFC0] data-open:bg-[#D1CFC0]/12 data-open:text-[#D1CFC0] [&_svg:not([class*='size-'])]:size-4.5";

const navDropdownCheckedItemClassName = cn(
  navDropdownItemClassName,
  "**:data-[slot$='item-indicator']:hidden data-checked:bg-[#D1CFC0]/14 data-checked:text-[#D1CFC0] data-checked:**:text-[#D1CFC0]",
);

function NavDropdown({ ...props }: React.ComponentProps<typeof DropdownMenu>) {
  return <DropdownMenu {...props} />;
}

function NavDropdownPortal({
  ...props
}: React.ComponentProps<typeof DropdownMenuPortal>) {
  return <DropdownMenuPortal {...props} />;
}

function NavDropdownTrigger({
  ...props
}: React.ComponentProps<typeof DropdownMenuTrigger>) {
  return <DropdownMenuTrigger {...props} />;
}

function NavDropdownContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      className={cn(navDropdownContentClassName, className)}
      {...props}
    >
      <Noise className="-z-10" />
      {children}
    </DropdownMenuContent>
  );
}

function NavDropdownGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuGroup>) {
  return <DropdownMenuGroup {...props} />;
}

function NavDropdownItem({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuItem>) {
  return (
    <DropdownMenuItem
      className={cn(navDropdownItemClassName, className)}
      {...props}
    />
  );
}

function NavDropdownCheckboxItem({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuCheckboxItem>) {
  return (
    <DropdownMenuCheckboxItem
      className={cn(navDropdownCheckedItemClassName, className)}
      {...props}
    />
  );
}

function NavDropdownRadioGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuRadioGroup>) {
  return <DropdownMenuRadioGroup {...props} />;
}

function NavDropdownAnimatedRadioGroup({
  className,
  value,
  defaultValue,
  onValueChange,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuRadioGroup>) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = React.useState({ y: 0, height: 0 });

  const syncIndicator = React.useCallback(() => {
    const root = rootRef.current;
    if (!root) return;

    const active = root.querySelector<HTMLElement>(
      '[data-slot="dropdown-menu-radio-item"][data-state="checked"]',
    );
    if (!active) return;

    const next = { y: active.offsetTop, height: active.offsetHeight };
    setIndicator((previous) =>
      previous.y === next.y && previous.height === next.height
        ? previous
        : next,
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
      '[data-slot="dropdown-menu-radio-item"]',
    )) {
      resizeObserver.observe(item);
    }

    const mutationObserver = new MutationObserver(syncIndicator);
    mutationObserver.observe(root, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-state"],
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [syncIndicator]);

  return (
    <DropdownMenuRadioGroup
      ref={rootRef}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        onValueChange?.(next);
        requestAnimationFrame(syncIndicator);
      }}
      className={cn(
        "relative isolate **:data-[slot=dropdown-menu-radio-item]:z-10 **:data-[slot=dropdown-menu-radio-item]:data-checked:bg-transparent",
        className,
      )}
      {...props}
    >
      <motion.span
        aria-hidden
        initial={false}
        animate={{ y: indicator.y, height: indicator.height }}
        transition={{ type: "spring", bounce: 0.18, duration: 0.38 }}
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 rounded-[7px] bg-[#D1CFC0]/14"
      />
      {children}
    </DropdownMenuRadioGroup>
  );
}

function NavDropdownRadioItem({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuRadioItem>) {
  return (
    <DropdownMenuRadioItem
      className={cn(navDropdownCheckedItemClassName, className)}
      {...props}
    />
  );
}

function NavDropdownLabel({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuLabel>) {
  return (
    <DropdownMenuLabel
      className={cn("text-[#D1CFC0]/55", className)}
      {...props}
    />
  );
}

function NavDropdownSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuSeparator>) {
  return (
    <DropdownMenuSeparator
      className={cn("-mx-0.5 my-2 bg-[#D1CFC0]/18", className)}
      {...props}
    />
  );
}

function NavDropdownShortcut({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuShortcut>) {
  return (
    <DropdownMenuShortcut
      className={cn(
        "text-[#D1CFC0]/55 group-focus/dropdown-menu-item:text-[#D1CFC0]",
        className,
      )}
      {...props}
    />
  );
}

function NavDropdownSub({
  ...props
}: React.ComponentProps<typeof DropdownMenuSub>) {
  return <DropdownMenuSub {...props} />;
}

function NavDropdownSubTrigger({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuSubTrigger>) {
  return (
    <DropdownMenuSubTrigger
      className={cn(navDropdownItemClassName, className)}
      {...props}
    />
  );
}

function NavDropdownSubContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuSubContent>) {
  return (
    <DropdownMenuSubContent
      className={cn(navDropdownContentClassName, className)}
      {...props}
    >
      <Noise className="-z-10" />
      {children}
    </DropdownMenuSubContent>
  );
}

export {
  NavDropdown,
  NavDropdownPortal,
  NavDropdownTrigger,
  NavDropdownContent,
  NavDropdownGroup,
  NavDropdownLabel,
  NavDropdownItem,
  NavDropdownCheckboxItem,
  NavDropdownRadioGroup,
  NavDropdownAnimatedRadioGroup,
  NavDropdownRadioItem,
  NavDropdownSeparator,
  NavDropdownShortcut,
  NavDropdownSub,
  NavDropdownSubTrigger,
  NavDropdownSubContent,
};
