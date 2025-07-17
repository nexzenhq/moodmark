"use client"

import React from "react"

import { cn } from "~features/utils"

interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  wrapperClassName?: string
  iconClassName?: string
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
    ref
  ) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onCheckedChange?.(e.target.checked)
    }

    return (
      <div
        className={cn(
          "relative plasmo-inline-flex plasmo-items-center",
          wrapperClassName
        )}>
        <input
          type="checkbox"
          ref={ref}
          checked={checked}
          onChange={handleChange}
          className="plasmo-sr-only"
          {...props}
        />
        <div
          className={cn(
            "plasmo-size-7 plasmo-rounded plasmo-border-2 plasmo-transition-all plasmo-cursor-pointer plasmo-grid plasmo-place-items-center plasmo-backdrop-blur-sm plasmo-backdrop-saturate-200 ",
            checked
              ? "plasmo-bg-indigo-500/85 plasmo-border-indigo-500/85 dark:plasmo-bg-indigo-400/85 dark:plasmo-border-indigo-400/85 plasmo-shadow-[0px_0px_35px_7px_rgba(124,134,255,0.5)]"
              : " plasmo-border-zinc-400/80 plasmo-bg-zinc-400/80 hover:plasmo-border-zinc-500/80",
            className
          )}
          //   plasmo-border-zinc-300 plasmo-bg-white plasmo-hover:plasmo-border-zinc-400
          // dark:plasmo-border-zinc-400/80 dark:plasmo-bg-zinc-400/80 dark:hover:plasmo-border-zinc-500
          onClick={() => onCheckedChange?.(!checked)}>
          {checked && (
            <svg
              className={cn("plasmo-size-5 plasmo-text-white", iconClassName)}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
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
    )
  }
)

Checkbox.displayName = "Checkbox"
export { Checkbox }
