import {
  Grid2x2,
  Grid3x2,
  Maximize,
  Smartphone,
  StretchVertical
} from "lucide-react"
import type React from "react"

import { cn } from "~features/utils"

import { RadioGroup, RadioGroupItem } from "./radio-group"

interface LayoutOption {
  value: string
  icon: React.ReactNode
  label: string
}

interface LayoutSelectorProps {
  value?: string
  onValueChange?: (value: string) => void
  className?: string
}

const LayoutSelector: React.FC<LayoutSelectorProps> = ({
  value,
  onValueChange,
  className
}) => {
  const layouts: LayoutOption[] = [
    {
      value: "2grid",
      label: "two gird",
      icon: <Grid2x2 className="size-3" />
    },
    {
      value: "moodmark-cs-threeColumn",
      label: "three column gird",
      icon: <Grid3x2 className="size-3" />
    },
    {
      value: "moodmark-cs-long",
      label: "long",
      icon: <StretchVertical className="size-3" />
    },
    {
      value: "moodmark-cs-fullscreen",
      label: "fullscreen",
      icon: <Maximize className="size-3" />
    },
    {
      value: "moodmark-cs-mobile",
      label: "mobile",
      icon: <Smartphone className="size-3" />
    }
  ]

  return (
    <div
      className={cn(
        "plasmo-inline-flex plasmo-items-center plasmo-justify-center plasmo-rounded-md plasmo-bg-zinc-500/20 dark:plasmo-bg-zinc-950/35 plasmo-text-zinc-900 dark:plasmo-text-zinc-400  plasmo-gap-0 plasmo-h-9",
        className
      )}>
      <RadioGroup
        value={value}
        onValueChange={onValueChange}
        className="plasmo-flex plasmo-gap-0 ">
        {layouts.map((layout) => (
          <RadioGroupItem
            key={layout.value}
            value={layout.value}
            title={layout.label}
            // Removed the conflicting text color class here
            className="plasmo-flex plasmo-items-center plasmo-justify-center plasmo-rounded-md plasmo-border-0 plasmo-bg-transparent hover:plasmo-bg-zinc-500/35  dark:hover:plasmo-bg-zinc-500/25 data-[state=checked]:plasmo-bg-indigo-500/25 data-[state=checked]:plasmo-shadow-sm dark:data-[state=checked]:plasmo-bg-indigo-400/20 plasmo-cursor-pointer plasmo-size-10 dark:hover:plasmo-text-zinc-100 data-[state=checked]:dark:hover:plasmo-text-indigo-400 plasmo-h-9">
            {layout.icon}
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </div>
  )
}

export { LayoutSelector }
