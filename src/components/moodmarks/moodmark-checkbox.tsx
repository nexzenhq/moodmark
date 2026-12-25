"use client";

import React from "react";

import { cn } from "@/lib/utils/index";

interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  wrapperClassName?: string;
  iconClassName?: string;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      className,
      wrapperClassName,
      iconClassName,
      checked = false,
      onCheckedChange,
      ...props
    },
    ref,
  ) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onCheckedChange?.(e.target.checked);
    };

    return (
      <div
        className={cn("relative inline-flex items-center", wrapperClassName)}
      >
        <input
          type="checkbox"
          ref={ref}
          checked={checked}
          onChange={handleChange}
          className="sr-only"
          {...props}
        />
        <div
          className={cn(
            "grid size-7 cursor-pointer place-items-center rounded border-2 backdrop-blur-sm backdrop-saturate-200 transition-all",
            checked
              ? "border-primary/85 bg-primary/85 shadow-[0px_0px_35px_7px_rgba(247,111,83,0.5)]"
              : "border-stone-400/80 bg-stone-400/80 hover:border-stone-500/80",
            className,
          )}
          //   border-zinc-300 bg-white hover:border-zinc-400
          // dark:border-zinc-400/80 dark:bg-zinc-400/80 dark:hover:border-zinc-500
          onClick={() => onCheckedChange?.(!checked)}
        >
          {checked && (
            <svg
              className={cn("size-5 text-white", iconClassName)}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M5 13l4 4L19 7"
              />
            </svg>
          )}
        </div>
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";
export { Checkbox };
