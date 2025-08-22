import { ChevronUp } from "lucide-react"
import React, { useEffect, useState } from "react"

import { Button } from "./button"

interface ToTopButtonProps {
  scrollToTop?: () => void
}

export const ToTopButton = ({ scrollToTop }: ToTopButtonProps) => {
  const [isVisible, setIsVisible] = useState(false)
  const [lastScrollY, setLastScrollY] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const isScrollingUp = currentScrollY < lastScrollY
      const isScrolledDown = currentScrollY > 100

      setIsVisible(isScrollingUp && isScrolledDown)
      setLastScrollY(currentScrollY)
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [lastScrollY])

  const handleScrollToTop = () => {
    if (scrollToTop) {
      scrollToTop()
    } else {
      // Fallback to default smooth scroll
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      })
    }
  }

  if (!isVisible) return null

  return (
    <button
      id="go to top"
      onClick={handleScrollToTop}
      className="to-top-anim plasmo-fixed plasmo-bottom-5 plasmo-right-6 plasmo-z-50 plasmo-bg-indigo-400/85 dark:plasmo-bg-zinc-600/85 plasmo-backdrop-blur-lg plasmo-size-8 plasmo-flex plasmo-justify-center plasmo-items-center plasmo-shadow-lg plasmo-transition-all plasmo-duration-300 hover:plasmo-scale-110 hover:plasmo-bg-indigo-500/90 dark:hover:plasmo-bg-zinc-500/90 plasmo-rounded-lg"
      title="Scroll to top">
      <ChevronUp className="plasmo-size-6 " />
    </button>
  )
}
