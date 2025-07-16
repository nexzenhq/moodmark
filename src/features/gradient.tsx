import gradientImg from "data-base64:/assets/gradient.png"

import { cn } from "~features/utils"

type TGradient = {
  className?: string
}

export function Gradient({ className }: TGradient) {
  return (
    <img
      className={cn(
        "plasmo-w-full plasmo-fixed  plasmo-top-0 plasmo-left-0 dark:plasmo-opacity-55",
        className
      )}
      src={gradientImg}></img>
  )
}
