import { cva, type VariantProps } from "class-variance-authority"
import React from "react"

import { cn } from "~features/utils"

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const inputVariants = cva(
  "plasmo-flex plasmo-h-10 plasmo-w-full plasmo-rounded-md plasmo-bg-white plasmo-px-3 plasmo-py-2 plasmo-text-sm file:plasmo-border-0 file:plasmo-bg-transparent file:plasmo-text-sm file:plasmo-font-medium plasmo-placeholder:text-zinc-500 disabled:plasmo-cursor-not-allowed disabled:plasmo-opacity-50 dark:plasmo-bg-zinc-950 dark:plasmo-placeholder:text-zinc-400",
  {
    variants: {
      borderless: {
        true: "plasmo-border-0 focus-visible:plasmo-ring-0 focus-visible:plasmo-outline-none dark:plasmo-border-0 dark:focus-visible:plasmo-ring-0",
        false:
          "plasmo-border plasmo-border-zinc-200 focus-visible:plasmo-ring-2 focus-visible:plasmo-ring-indigo-600 focus-visible:plasmo-ring-offset-2 dark:plasmo-border-zinc-800 dark:focus-visible:plasmo-ring-indigo-400 dark:plasmo-ring-offset-zinc-950 plasmo-ring-offset-white"
      }
    },
    defaultVariants: {
      borderless: false
    }
  }
)

type InputVariants = VariantProps<typeof inputVariants>

const Input = React.forwardRef<HTMLInputElement, InputProps & InputVariants>(
  ({ className, type, borderless, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(inputVariants({ borderless }), className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input, inputVariants }
