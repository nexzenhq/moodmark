import { cva, type VariantProps } from "class-variance-authority"
import React from "react"

import { cn } from "~features/utils"

const testClassName =
  "plasmo-border-transparent plasmo-font-semibold plasmo-bg-indigo-500/20 plasmo-text-indigo-500 plasmo-hover:bg-indigo-700 dark:plasmo-bg-indigo-500/25 dark:plasmo-text-indigo-100 dark:hover:plasmo-bg-indigo-500/30"
const badgeVariants = cva(
  "plasmo-inline-flex plasmo-items-center plasmo-rounded-full plasmo-border plasmo-px-2.5 plasmo-py-0.5 plasmo-text-xs plasmo-font-normal plasmo-transition-colors focus:plasmo-outline-none focus:plasmo-ring-2 focus:plasmo-ring-zinc-950 focus:plasmo-ring-offset-2 dark:focus:plasmo-ring-zinc-300",
  {
    variants: {
      variant: {
        default:
          "plasmo-border-transparent plasmo-bg-indigo-600 plasmo-text-white plasmo-hover:bg-indigo-700 dark:plasmo-bg-indigo-600 dark:plasmo-text-white dark:hover:plasmo-bg-indigo-700",
        secondary:
          "plasmo-border-transparent plasmo-bg-zinc-100 plasmo-text-zinc-900 plasmo-hover:bg-zinc-200 dark:plasmo-bg-zinc-800 dark:plasmo-text-zinc-50 dark:hover:plasmo-bg-zinc-700",
        destructive:
          "plasmo-border-transparent plasmo-bg-red-600 plasmo-text-white plasmo-hover:bg-red-700 dark:plasmo-bg-red-600 dark:plasmo-text-white dark:hover:plasmo-bg-red-700",
        outline:
          "plasmo-text-zinc-950 dark:plasmo-text-zinc-50 plasmo-border-zinc-200 dark:plasmo-border-zinc-800",
        transparent: testClassName
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(badgeVariants({ variant, className }))}
        {...props}
      />
    )
  }
)
Badge.displayName = "Badge"

export { Badge, badgeVariants }
