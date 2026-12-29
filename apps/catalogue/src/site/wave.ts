// The icon in the footer waves its brush as a wizard waves a wand: a slow lift, a flick to the right, a flick to the
// left, and it is still again. It is the small joke at the end of the page, so it stays rare: once in 30 seconds, only
// while the icon is on the screen and the tab is looked at, and never for a visitor who asked for less motion. The
// movement is in site.css, under x-wand.
import * as React from "react";
import { still } from "./motion";

/** From the start of one wave to the start of the next. */
export const EVERY = 30_000;
/** How long the icon is on the screen before it waves for the first time. */
export const FIRST = 2_000;

export function useWave(icon: React.RefObject<SVGSVGElement | null>) {
  React.useEffect(() => {
    const el = icon.current;
    if (!el || typeof IntersectionObserver === "undefined" || still()) return;
    let seen = false;
    let last = -Infinity;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const plan = (least: number) => {
      clearTimeout(timer);
      if (seen && !document.hidden) timer = setTimeout(wave, Math.max(least, last + EVERY - Date.now()));
    };
    const wave = () => {
      // On the first page the icon is only here once the falling parts have landed in it. See falling.tsx.
      if (el.style.opacity === "0") return plan(500);
      last = Date.now();
      if (!still()) el.dataset.wave = "";
      plan(EVERY);
    };
    const rest = (e: AnimationEvent) => {
      if (e.animationName === "x-wand-point") delete el.dataset.wave;
    };
    const look = () => plan(FIRST);
    const watch = new IntersectionObserver((entries) => {
      seen = entries.at(-1)!.isIntersecting;
      look();
    });
    watch.observe(el);
    el.addEventListener("animationend", rest);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
      el.removeEventListener("animationend", rest);
      document.removeEventListener("visibilitychange", look);
      delete el.dataset.wave;
    };
  }, [icon]);
}
