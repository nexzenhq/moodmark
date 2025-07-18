import { cva, type VariantProps } from "class-variance-authority"
import React from "react"

import { cn } from "./utils"

// import { Tooltip } from "./tooltip"

const baseClassName =
  "plasmo-inline-flex plasmo-items-center plasmo-justify-center plasmo-whitespace-nowrap plasmo-rounded-md plasmo-text-sm plasmo-font-medium plasmo-ring-offset-white plasmo-transition-colors plasmo-focus-visible:outline-none plasmo-focus-visible:ring-2 plasmo-focus-visible:ring-zinc-950 plasmo-focus-visible:ring-offset-2 plasmo-disabled:pointer-events-none plasmo-disabled:opacity-50 dark:plasmo-ring-offset-zinc-950 dark:plasmo-focus-visible:ring-zinc-300 plasmo-cursor-pointer "

const testClassName = ""

const buttonVariants = cva(baseClassName, {
  variants: {
    variant: {
      default:
        "plasmo-font-semibold plasmo-text-indigo-500 plasmo-bg-indigo-400/45 hover:plasmo-bg-indigo-400/60 dark:plasmo-bg-indigo-500/55  dark:plasmo-text-indigo-200 dark:hover:plasmo-bg-indigo-500/80 dark:hover:plasmo-text-indigo-100",
      destructive:
        "plasmo-bg-rose-400/35 plasmo-text-rose-700 hover:plasmo-bg-rose-400/50 dark:plasmo-text-rose-200 dark:hover:plasmo-text-rose-50 dark:plasmo-bg-rose-600/35  dark:hover:plasmo-bg-rose-600/50",
      outline:
        "plasmo-border plasmo-border-zinc-200 plasmo-bg-white hover:plasmo-bg-zinc-100 hover:plasmo-text-zinc-900 dark:plasmo-border-zinc-800 dark:plasmo-bg-zinc-950 dark:hover:plasmo-bg-zinc-800 dark:hover:plasmo-text-zinc-50",
      secondary:
        "plasmo-bg-zinc-100 plasmo-text-zinc-500 hover:plasmo-bg-zinc-200 dark:plasmo-bg-zinc-800 dark:plasmo-text-zinc-50 dark:hover:plasmo-bg-zinc-700 plasmo-shadow-sm",
      ghost:
        "hover:plasmo-bg-zinc-100 hover:plasmo-text-zinc-900 dark:hover:plasmo-bg-zinc-800 dark:hover:plasmo-text-zinc-50",
      link: "plasmo-text-indigo-600 plasmo-underline-offset-4 hover:plasmo-underline dark:plasmo-text-indigo-400",
      navbtn:
        "plasmo-bg-zinc-500/20 plasmo-text-zinc-900 hover:plasmo-bg-zinc-500/30 dark:plasmo-text-zinc-400 dark:hover:plasmo-text-zinc-100 dark:plasmo-bg-zinc-950/35 dark:hover:plasmo-bg-zinc-600/35"
    },
    size: {
      default: "plasmo-h-10 plasmo-px-4 plasmo-py-2",
      sm: "plasmo-h-9 plasmo-rounded-md plasmo-px-3",
      lg: "plasmo-h-11 plasmo-rounded-md plasmo-px-8",
      icon: "plasmo-h-10 plasmo-w-10"
    }
  },
  defaultVariants: {
    variant: "default",
    size: "default"
  }
})

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  tooltip?: string
  tooltipSide?: "top" | "bottom" | "left" | "right"
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      tooltip,
      tooltipSide = "top",
      ...props
    },
    ref
  ) => {
    const button = (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
    // if (tooltip) {
    //   return (
    //     <Tooltip content={tooltip} side={tooltipSide}>
    //       {button}
    //     </Tooltip>
    //   )
    // }

    return button
  }
)

Button.displayName = "Button"

export { Button }
