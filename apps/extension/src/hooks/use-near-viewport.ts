import { useCallback, useState } from "react";

/**
 * True once the element has come within `margin` of the viewport, and from
 * then on. Pass the returned ref callback to the element.
 */
export const useNearViewport = <T extends Element>(margin = "800px") => {
  const [near, setNear] = useState(false);

  const ref = useCallback(
    (element: T | null) => {
      if (!element || near) return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          setNear(true);
          observer.disconnect();
        },
        { rootMargin: margin },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [margin, near],
  );

  return { ref, near };
};
