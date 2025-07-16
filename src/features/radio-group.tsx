import React, { createContext, useContext } from "react"

import { cn } from "~features/utils"

interface RadioGroupContextValue {
  value?: string
  onValueChange?: (value: string) => void
  name?: string
}

const RadioGroupContext = createContext<RadioGroupContextValue>({})

interface RadioGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  value?: string
  onValueChange?: (value: string) => void
  name?: string
}

const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ className, value, onValueChange, name, ...props }, ref) => {
    return (
      <RadioGroupContext.Provider value={{ value, onValueChange, name }}>
        <div
          ref={ref}
          className={cn("grid gap-2", className)}
          role="radiogroup"
          {...props}
        />
      </RadioGroupContext.Provider>
    )
  }
)
RadioGroup.displayName = "RadioGroup"

interface RadioGroupItemProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  value: string
  icon?: React.ReactNode
  label?: string
  description?: string
}

const RadioGroupItem = React.forwardRef<HTMLInputElement, RadioGroupItemProps>(
  ({ className, value, icon, label, description, children, ...props }, ref) => {
    const context = useContext(RadioGroupContext)
    const isChecked = context.value === value
    const inputId = React.useId()

    const handleChange = () => {
      context.onValueChange?.(value)
    }

    // If no label/description and only children, render as compact layout selector style
    const isCompact = !label && !description && children

    return (
      <div className="relative">
        <input
          ref={ref}
          type="radio"
          id={inputId}
          name={context.name}
          value={value}
          checked={isChecked}
          onChange={handleChange}
          className="plasmo-sr-only"
          {...props}
        />
        <label
          htmlFor={inputId}
          className={cn(
            "cursor-pointer transition-all",
            isCompact
              ? cn(
                  isChecked
                    ? "plasmo-bg-white plasmo-shadow-sm dark:plasmo-bg-zinc-900 plasmo-text-indigo-600 dark:plasmo-text-indigo-400"
                    : "hover:plasmo-bg-white dark:hover:plasmo-bg-zinc-700"
                )
              : cn(
                  "plasmo-flex plasmo-items-center plasmo-space-x-3 plasmo-rounded-lg plasmo-border-2 plasmo-p-4 hover:plasmo-bg-zinc-50 dark:hover:plasmo-bg-zinc-800/50",
                  isChecked
                    ? "plasmo-border-indigo-600 plasmo-bg-indigo-50 dark:plasmo-border-indigo-400 dark:plasmo-bg-indigo-950/50"
                    : "plasmo-border-zinc-200 plasmo-bg-white dark:plasmo-border-zinc-800 dark:plasmo-bg-zinc-950"
                ),
            className
          )}>
          {!isCompact && (
            <>
              {/* Custom Radio Button */}
              <div className="relative flex-shrink-0">
                <div
                  className={cn(
                    "plasmo-w-4 plasmo-h-4 plasmo-rounded-full plasmo-border-2 plasmo-transition-colors",
                    isChecked
                      ? "plasmo-border-indigo-600 dark:plasmo-border-indigo-400"
                      : "plasmo-border-zinc-300 dark:plasmo-border-zinc-600"
                  )}>
                  {isChecked && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="plasmo-w-2 plasmo-h-2 plasmo-rounded-full plasmo-bg-indigo-600 dark:plasmo-bg-indigo-400" />
                    </div>
                  )}
                </div>
              </div>

              {/* Icon */}
              {icon && (
                <div
                  className={cn(
                    "plasmo-flex-shrink-0 plasmo-transition-colors",
                    isChecked
                      ? "plasmo-text-indigo-600 dark:plasmo-text-indigo-400"
                      : "plasmo-text-zinc-500 dark:plasmo-text-zinc-400"
                  )}>
                  {icon}
                </div>
              )}

              {/* Content */}
              <div className="plasmo-flex-1 plasmo-min-w-0">
                {label && (
                  <div
                    className={cn(
                      "plasmo-font-medium plasmo-transition-colors",
                      isChecked
                        ? "plasmo-text-indigo-900 dark:plasmo-text-indigo-100"
                        : "plasmo-text-zinc-900 dark:plasmo-text-zinc-100"
                    )}>
                    {label}
                  </div>
                )}
                {description && (
                  <div className="plasmo-text-sm plasmo-text-zinc-500 dark:plasmo-text-zinc-400 plasmo-mt-1">
                    {description}
                  </div>
                )}
              </div>
            </>
          )}

          {children}
          {/* Focus ring */}
          <div
            className={cn(
              "plasmo-absolute plasmo-inset-0 plasmo-rounded-lg plasmo-ring-2 plasmo-ring-offset-2 plasmo-ring-offset-white dark:plasmo-ring-offset-zinc-950 plasmo-transition-opacity",
              isChecked
                ? "plasmo-ring-indigo-600 dark:plasmo-ring-indigo-400 plasmo-opacity-0"
                : "plasmo-ring-transparent plasmo-opacity-0"
            )}
          />
        </label>
      </div>
    )
  }
)
RadioGroupItem.displayName = "RadioGroupItem"

export { RadioGroup, RadioGroupItem }
