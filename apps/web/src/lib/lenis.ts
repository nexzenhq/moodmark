import Lenis from "lenis";
import "lenis/dist/lenis.css";

// Smooth wheel scrolling and in-page links. Recreated per page, because the
// ClientRouter resets the <html> classes Lenis adds. Off under reduced motion,
// where the page scrolls natively. Its frame loop idles while not scrolling.
let lenis: Lenis | undefined;

/** The current page's Lenis, created on first use. */
export const getLenis = () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
  lenis ??= new Lenis({ autoRaf: true });
  return lenis;
};

document.addEventListener("astro:page-load", getLenis);
document.addEventListener("astro:before-swap", () => {
  lenis?.destroy();
  lenis = undefined;
});

// Runs in the capture phase, because Lenis must measure the target before the
// router jumps to it. Lenis's own `anchors` option measures after the jump.
const handleAnchorClick = (event: MouseEvent) => {
  if (event.button || event.metaKey || event.ctrlKey) return;
  if (event.shiftKey || event.altKey) return;
  const link =
    event.target instanceof Element ? event.target.closest("a") : null;
  if (!link?.hash || link.target) return;
  if (link.origin + link.pathname !== location.origin + location.pathname)
    return;
  getLenis()?.scrollTo(link.hash);
};
document.addEventListener("click", handleAnchorClick, { capture: true });
