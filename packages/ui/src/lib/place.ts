/* Puts a floating panel beside the control it belongs to, and keeps it there. Every overlay shares it.
   Our own, because the browser can place a panel by itself only from iOS 26 on. */
export type Side = "top" | "right" | "bottom" | "left";
export type Align = "start" | "center" | "end";
export interface Place {
  side: Side;
  align: Align;
  /** The gap between the panel and its control, in pixels. */
  gap: number;
}

const OTHER = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

function place(panel: HTMLElement, control: DOMRect, { side, align, gap }: Place) {
  const w = panel.offsetWidth;
  const h = panel.offsetHeight;
  const screenW = document.documentElement.clientWidth;
  const screenH = window.innerHeight;
  const room = {
    top: control.top - gap - h,
    bottom: screenH - control.bottom - gap - h,
    left: control.left - gap - w,
    right: screenW - control.right - gap - w,
  };
  // The other side when this one is too small, unless that one is smaller still.
  const to = room[side] < 0 && room[OTHER[side]] > room[side] ? OTHER[side] : side;
  const upright = to === "top" || to === "bottom";
  // Written right to left, a line starts at its right end.
  const swap = upright && align !== "center" && getComputedStyle(panel).direction === "rtl";
  const at = swap ? (align === "start" ? "end" : "start") : align;
  // Along the control's edge, and then slid until it is on the screen.
  const along = (start: number, end: number, size: number, screen: number) =>
    Math.max(0, Math.min(at === "start" ? start : at === "end" ? end - size : (start + end - size) / 2, screen - size));
  const x = upright ? along(control.left, control.right, w, screenW) : to === "left" ? control.left - gap - w : control.right + gap;
  const y = upright ? (to === "top" ? control.top - gap - h : control.bottom + gap) : along(control.top, control.bottom, h, screenH);
  panel.style.left = `${x}px`;
  panel.style.top = `${y}px`;
  // In a browser without the popover feature the panel is an ordinary box, and something around it may shift it and cut it
  // off, as a Dialog does. Then it did not come to stand where it was put, and it lies in the page like any other box.
  if (!panel.hasAttribute("popover")) {
    const is = panel.getBoundingClientRect();
    if (Math.abs(is.left - x) > 1 || Math.abs(is.top - y) > 1) panel.style.position = "static";
  }
  panel.dataset.side = to;
  // The opening movement grows out of the control: from its middle, on the edge that faces it.
  panel.style.transformOrigin = upright
    ? `${(control.left + control.right) / 2 - x}px ${to === "top" ? "100%" : "0%"}`
    : `${to === "left" ? "100%" : "0%"} ${(control.top + control.bottom) / 2 - y}px`;
}

/** Places the panel now, and again whenever it, its control or the window is not as it was. It looks once in every
 *  frame, so it does not matter why: a scroll, a line of text that arrives above, a control that grows. Returns the
 *  function that ends it. */
export function keepPlaced(panel: HTMLElement, control: HTMLElement, where: Place) {
  let frame = 0;
  let last = "";
  const look = () => {
    const c = control.getBoundingClientRect();
    const now = [c.left, c.top, c.width, c.height, panel.offsetWidth, panel.offsetHeight, document.documentElement.clientWidth, window.innerHeight].join();
    if (now !== last) place(panel, c, where);
    last = now;
    frame = requestAnimationFrame(look);
  };
  look();
  return () => cancelAnimationFrame(frame);
}
