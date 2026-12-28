// When a part of the first page may move. Each part waits until it is scrolled to, plays once, and stays.
// Nothing moves for a visitor who asked for less motion.
import * as React from "react";

/** Not set: at rest, as the page is built. "armed": waiting to be seen. "run": seen, so it plays. */
export type Motion = "armed" | "run" | undefined;

/** True for a visitor who asked for less motion, and where there is no browser to ask. */
export const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How often a part is looked at while it comes into view. */
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/** The share of a part that must show before it plays. On a screen too low to ever show that much, such as a
    page zoomed far in, it is what the screen can show. Asked each time, because a page in a frame can start
    with no height at all. */
const enough = (el: HTMLElement, share: number) => (innerHeight ? Math.min(share, (0.7 * innerHeight) / Math.max(1, el.offsetHeight)) - 0.01 : 1);

/** Turns to "run" once, when `share` of the element is on the screen. */
export function useSeen(ref: React.RefObject<HTMLElement | null>, share: number): Motion {
  const [motion, setMotion] = React.useState<Motion>(undefined);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || still()) return;
    setMotion("armed");
    const watch = new IntersectionObserver(
      (seen) => {
        const last = seen.at(-1)!;
        if (!last.isIntersecting || last.intersectionRatio < enough(el, share)) return;
        setMotion("run");
        watch.disconnect();
      },
      { threshold: STEPS },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, share]);
  return motion;
}

/** Every `.x-plays` inside `root` waits, plays once when it is scrolled to, and stays. What moves in it, and
    how, is in site.css. `data-share` is how much of it must show first, `data-plays` a name to be told about. */
export function usePlays(root: React.RefObject<HTMLElement | null>, onPlay: (name: string) => void) {
  const told = React.useRef(onPlay);
  told.current = onPlay;
  React.useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined" || still()) return;
    const parts = [...root.current.querySelectorAll<HTMLElement>(".x-plays")];
    const watch = new IntersectionObserver(
      (seen) => {
        for (const { target, isIntersecting, intersectionRatio } of seen) {
          const el = target as HTMLElement;
          if (!isIntersecting || intersectionRatio < enough(el, Number(el.dataset.share ?? 0.3))) continue;
          el.dataset.motion = "run";
          watch.unobserve(el);
          if (el.dataset.plays) told.current(el.dataset.plays);
        }
      },
      { threshold: STEPS },
    );
    for (const el of parts) {
      el.dataset.motion = "armed";
      watch.observe(el);
    }
    return () => watch.disconnect();
  }, [root]);
}
