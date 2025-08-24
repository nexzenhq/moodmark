import noBookmarkBg from "data-base64:/assets/bg.png"
import { CircleAlert, Download, Sparkles } from "lucide-react"
import { useRef } from "react"

import { Logo } from "~features/Logo"
import { cn } from "~features/utils"

import { Button } from "./button"

type TNoBookmark = {
  className?: string
  handleImport: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export function NoBookmark({ className, handleImport }: TNoBookmark) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <div className="plasmo-fixed plasmo-top-1/2 plasmo-left-1/2 plasmo-transform plasmo-translate-x-[-50%] plasmo-translate-y-[-50%] plasmo-z-10 plasmo-text-zinc-950 dark:plasmo-text-zinc-50">
        <div className="plasmo-flex plasmo-flex-col plasmo-items-center plasmo-justify-center plasmo-gap-12">
          <Logo
            className="plasmo-max-w-[120px] plasmo-w-full plasmo-h-fit plasmo-animate-float"
            fillClassName="plasmo-fill-indigo-500/50 dark:plasmo-fill-indigo-400/50"
          />
          <div className="">
            <h1 className="plasmo-text-3xl plasmo-px-4 plasmo-font-medium plasmo-mb-3">
              Add some moodmarks first.
            </h1>
            <a
              href="https://moodmark.ardastroid.com/insperations"
              target="_blank">
              <Button
                className="plasmo-w-full"
                title="find bookmark worthy insperations">
                <Sparkles className="plasmo-mr-2 plasmo-size-4" />
                Insperations
              </Button>
            </a>

            <Button
              className="plasmo-w-full plasmo-mt-2"
              variant="secondary"
              title="import bookmarks from json file"
              onClick={() => fileInputRef.current?.click()}>
              <Download className="plasmo-mr-2 plasmo-size-4" />
              Import Moodmarks
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={handleImport}
            />
          </div>
        </div>
      </div>

      <img
        className={cn(
          "plasmo-w-full plasmo-fixed  plasmo-bottom-0 plasmo-left-0 plasmo-opacity-35 dark:plasmo-opacity-25   plasmo-pointer-events-none",
          className
        )}
        src={noBookmarkBg}></img>
      <div className="plasmo-text-sm plasmo-bg-zinc-100 plasmo-text-zinc-500 dark:plasmo-bg-zinc-800 dark:plasmo-text-zinc-50 plasmo-shadow-sm plasmo-text-center  plasmo-fixed plasmo-bottom-20 plasmo-left-1/2 plasmo-translate-x-[-50%]  plasmo-py-2  plasmo-rounded-lg plasmo-px-4 plasmo-w-fit plasmo-flex plasmo-flex-wrap plasmo-items-center plasmo-justify-center plasmo-gap-2 plasmo-font-medium dark:plasmo-font-normal z-10">
        <CircleAlert width={15} height={15} strokeWidth={2} />
        Tip: Don't resize the window while viewing the bookmarks in iframe to
        prevent cpu overload
      </div>
    </>
  )
}
