import * as React from "react";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

/** Calls `look` after each render, and when the size of the element or of one of its children changes: a window, the
 *  letters, a panel that opens around it, a child that is added. */
export function useSizes(element: React.RefObject<HTMLElement | null>, look: () => void) {
  const sizes = React.useRef<ResizeObserver | null>(null);
  // Each element is watched once: watching it again tells its size again, and so without end.
  const watched = React.useRef(new WeakSet<Element>());
  const run = React.useCallback(() => {
    if (!element.current) return;
    for (const part of sizes.current ? Array.from(element.current.children) : []) {
      if (!watched.current.has(part)) sizes.current?.observe(part);
      watched.current.add(part);
    }
    look();
  }, [element, look]);
  useClientLayoutEffect(run);
  React.useEffect(() => {
    if (!element.current || typeof ResizeObserver === "undefined") return;
    watched.current = new WeakSet();
    sizes.current = new ResizeObserver(run);
    sizes.current.observe(element.current);
    run();
    return () => sizes.current?.disconnect();
  }, [element, run]);
}
