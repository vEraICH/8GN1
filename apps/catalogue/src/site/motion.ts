// When a part of the first page may move. Each part waits until it is scrolled to, plays once, and stays.
// Nothing moves for a visitor who asked for less motion.
import * as React from "react";

/** Not set: at rest, as the page is built. "armed": waiting to be seen. "run": seen, so it plays. */
export type Motion = "armed" | "run" | undefined;

/** True for a visitor who asked for less motion, and where there is no browser to ask. */
export const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Turns to "run" once, when `share` of the element is on the screen. On a screen too low to ever show that
    much, such as a page zoomed far in, it asks for what the screen can show. */
export function useSeen(ref: React.RefObject<HTMLElement | null>, share: number): Motion {
  const [motion, setMotion] = React.useState<Motion>(undefined);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || still()) return;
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

/** Every `.x-plays` inside `root` waits, plays once when it is scrolled to, and stays. What moves in it, and
    how, is in site.css. `data-share` is how much of it must show first, `data-plays` a name to be told about. */
export function usePlays(root: React.RefObject<HTMLElement | null>, onPlay: (name: string) => void) {
  const told = React.useRef(onPlay);
  told.current = onPlay;
  React.useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined" || still()) return;
    const parts = [...root.current.querySelectorAll<HTMLElement>(".x-plays")];
    const enough = (el: HTMLElement) => Math.min(Number(el.dataset.share ?? 0.3), (0.6 * innerHeight) / Math.max(1, el.offsetHeight));
    const watch = new IntersectionObserver(
      (seen) => {
        for (const { target, isIntersecting, intersectionRatio } of seen) {
          const el = target as HTMLElement;
          if (!isIntersecting || intersectionRatio < enough(el) - 0.01) continue;
          el.dataset.motion = "run";
          watch.unobserve(el);
          if (el.dataset.plays) told.current(el.dataset.plays);
        }
      },
      { threshold: [0.05, 0.12, 0.2, 0.3, 0.5, 0.7] },
    );
    for (const el of parts) {
      el.dataset.motion = "armed";
      watch.observe(el);
    }
    return () => watch.disconnect();
  }, [root]);
}
