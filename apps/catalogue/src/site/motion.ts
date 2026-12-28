// When a part of the first page may move. Nothing moves for a visitor who asked for less motion.
import * as React from "react";

/** Not set: at rest, as the page is built. "armed": waiting to be seen. "run": seen, so it plays. */
export type Motion = "armed" | "run" | undefined;

/** Turns to "run" once, when `share` of the element is on the screen. On a screen too low to ever show that
    much, such as a page zoomed far in, it asks for what the screen can show. */
export function useSeen(ref: React.RefObject<HTMLElement | null>, share: number): Motion {
  const [motion, setMotion] = React.useState<Motion>(undefined);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setMotion("armed");
    const enough = Math.min(share, (0.6 * innerHeight) / Math.max(1, el.offsetHeight));
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.some((s) => s.isIntersecting && s.intersectionRatio >= enough - 0.01)) return;
        setMotion("run");
        watch.disconnect();
      },
      { threshold: enough },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, share]);
  return motion;
}
