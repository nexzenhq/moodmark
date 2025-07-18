import React from "react"

import { cn } from "~features/utils"

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "plasmo-flex plasmo-min-h-[80px] plasmo-w-full plasmo-rounded-md plasmo-border plasmo-border-zinc-200 plasmo-bg-white plasmo-px-3 plasmo-py-2 plasmo-text-sm plasmo-ring-offset-white plasmo-placeholder:text-zinc-500 focus-visible:plasmo-outline-none focus-visible:plasmo-ring-2 focus-visible:plasmo-ring-indigo-600 focus-visible:plasmo-ring-offset-2 disabled:plasmo-cursor-not-allowed disabled:plasmo-opacity-50 dark:plasmo-border-zinc-800 dark:plasmo-bg-zinc-950 dark:plasmo-ring-offset-zinc-950 dark:plasmo-placeholder:text-zinc-400 dark:focus-visible:plasmo-ring-indigo-400",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
