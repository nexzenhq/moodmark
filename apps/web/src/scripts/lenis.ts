import Lenis from "lenis";
import "lenis/dist/lenis.css";

// The site's one Lenis instance: smooth wheel scrolling and in-page links.
// Undefined under reduced motion, where the page scrolls natively. Its frame
// loop idles while the page is not scrolling.
export const lenis = matchMedia("(prefers-reduced-motion: reduce)").matches
  ? undefined
  : new Lenis({ autoRaf: true, anchors: true });
