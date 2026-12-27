// C. Places a panel beside its trigger without anchor positioning: for Safari before 26, Chrome before 129, Firefox before 147.
export type Side = "top" | "right" | "bottom" | "left";
export type Align = "start" | "center" | "end";

const OTHER = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

export function place(panel: HTMLElement, trigger: HTMLElement, side: Side, align: Align, gap: number) {
  const t = trigger.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight;
  const W = document.documentElement.clientWidth, H = window.innerHeight;
  const room = { top: t.top - gap - h, bottom: H - t.bottom - gap - h, left: t.left - gap - w, right: W - t.right - gap - w };
  // The other side when this one is too small, unless that one is smaller still.
  const to = room[side] < 0 && room[OTHER[side]] > room[side] ? OTHER[side] : side;
  const along = (start: number, end: number, size: number, screen: number) => {
    const at = align === "start" ? start : align === "end" ? end - size : (start + end - size) / 2;
    return Math.max(0, Math.min(at, screen - size));
  };
  const upright = to === "top" || to === "bottom";
  const x = upright ? along(t.left, t.right, w, W) : to === "left" ? t.left - gap - w : t.right + gap;
  const y = upright ? (to === "top" ? t.top - gap - h : t.bottom + gap) : along(t.top, t.bottom, h, H);
  panel.style.left = `${x}px`;
  panel.style.top = `${y}px`;
}

/** Places it now, and again when anything scrolls, the window changes, or either of the two changes size. */
export function keepPlaced(panel: HTMLElement, trigger: HTMLElement, side: Side, align: Align, gap: number) {
  const again = () => place(panel, trigger, side, align, gap);
  const sizes = new ResizeObserver(again);
  sizes.observe(panel);
  sizes.observe(trigger);
  window.addEventListener("scroll", again, { capture: true, passive: true });
  window.addEventListener("resize", again);
  again();
  return () => {
    sizes.disconnect();
    window.removeEventListener("scroll", again, { capture: true });
    window.removeEventListener("resize", again);
  };
}

/** The point the opening movement grows from: the middle of the trigger, on the edge that faces it. */
export function origin(panel: HTMLElement, trigger: HTMLElement, side: Side) {
  const t = trigger.getBoundingClientRect(), left = panel.offsetLeft, top = panel.offsetTop;
  const x = (t.left + t.right) / 2 - left, y = (t.top + t.bottom) / 2 - top;
  return side === "top" || side === "bottom" ? `${x}px ${y < 0 ? "0%" : "100%"}` : `${x < 0 ? "0%" : "100%"} ${y}px`;
}
