import { X } from "lucide-react"
import React, { Children } from "react"

import type { Bookmark } from "~features/bookmark-storage"
import { Button } from "~features/button"

import { cn } from "./utils"

interface DialogBaseProps {
  children?: React.ReactNode
  onClose: () => void
  contentClassName?: string
  wrapperClassName?: string
  bgClassName?: string
  titleClassName?: string
  title?: string
}

export const DialogBase: React.FC<DialogBaseProps> = ({
  children,
  bgClassName,
  contentClassName,
  wrapperClassName,
  titleClassName,
  title,
  onClose
}) => {
  return (
    <div
      className={cn(
        "plasmo-fixed plasmo-inset-0 plasmo-bg-black/50 dark:plasmo-bg-black/70 plasmo-flex plasmo-items-center plasmo-justify-center plasmo-z-50",
        bgClassName
      )}>
      <div
        className={cn(
          "plasmo-bg-zinc-50/85 dark:plasmo-bg-zinc-900/65 plasmo-p-8 plasmo-rounded-xl plasmo-shadow-lg plasmo-flex plasmo-flex-col plasmo-w-full plasmo-max-w-[460px] plasmo-backdrop-blur-xl plasmo-backdrop-saturate-200 plasmo-relative",
          wrapperClassName
        )}>
        <Button
          className="plasmo-absolute plasmo-top-3 plasmo-right-3 plasmo-z-10 dark:plasmo-bg-zinc-600/20"
          onClick={onClose}
          variant="navbtn"
          size="icon"
          aria-label="Close">
          <X className="plasmo-size-5" />
        </Button>
        {title && (
          <div
            className={cn(
              "plasmo-mb-6 plasmo-text-2xl plasmo-font-bold plasmo-text-indigo-500 dark:plasmo-text-indigo-400 plasmo-text-left",
              titleClassName
            )}>
            {title}
          </div>
        )}

        <div className={cn(contentClassName)}>{children}</div>
      </div>
    </div>
  )
}
