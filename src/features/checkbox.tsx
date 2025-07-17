"use client"

import React from "react"

import { cn } from "~features/utils"

interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked = false, onCheckedChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onCheckedChange?.(e.target.checked)
    }

    return (
      <div className="relative plasmo-inline-flex plasmo-items-center">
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
            "plasmo-w-4 plasmo-h-4 plasmo-rounded plasmo-border-2 plasmo-transition-all plasmo-cursor-pointer",
            checked
              ? "plasmo-bg-indigo-600 plasmo-border-indigo-600 dark:plasmo-bg-indigo-600 dark:plasmo-border-indigo-600"
              : "plasmo-border-zinc-300 plasmo-bg-white plasmo-hover:plasmo-border-zinc-400 dark:plasmo-border-zinc-600 dark:plasmo-bg-zinc-950 dark:hover:plasmo-border-zinc-500",
            className
          )}
          onClick={() => onCheckedChange?.(!checked)}>
          {checked && (
            <svg
              className="plasmo-w-3 plasmo-h-3 plasmo-text-white plasmo-absolute plasmo-top-0.5 plasmo-left-0.5"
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
