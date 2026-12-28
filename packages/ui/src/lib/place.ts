/* Puts a floating panel beside the control it belongs to, and keeps it there. Every overlay shares it.
   Our own, because the browser can place a panel by itself only from iOS 26 on. */
export type Side = "top" | "right" | "bottom" | "left";
export type Align = "start" | "center" | "end";
export interface Place {
  side: Side;
  align: Align;
  /** The gap between the panel and its control, in pixels. */
  gap: number;
  /** For a panel that is used while a phone's keyboard is up. It stays in what can still be seen, and takes the side with
   *  more room if neither has enough. It stays on that side while there is room, so a list that gets shorter does not
   *  jump. The panel gets `--room`, the height there is for it, and `--beside`, the width to be at least. */
  clear?: boolean;
}

/** What can be seen of the window. The keyboard of a phone lies on top of the page and makes only this one smaller. A
 *  person who zooms in makes it smaller too, and then it does not count. */
function area(clear?: boolean) {
  const seen = clear ? window.visualViewport : null;
  if (seen && Math.abs(seen.scale - 1) < 0.01) return { left: seen.offsetLeft, top: seen.offsetTop, w: seen.width, h: seen.height };
  return { left: 0, top: 0, w: document.documentElement.clientWidth, h: window.innerHeight };
}

const OTHER = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

function place(panel: HTMLElement, control: DOMRect, { side: asked, align, gap, clear }: Place) {
  const seen = area(clear);
  const edge = clear ? gap : 0;
  const scrolled = panel.scrollTop;
  if (clear) {
    panel.style.removeProperty("--room");
    panel.style.setProperty("--beside", `${control.width}px`);
  }
  const w = panel.offsetWidth;
  let h = panel.offsetHeight;
  const room = {
    top: control.top - seen.top - gap - edge - h,
    bottom: seen.top + seen.h - control.bottom - gap - edge - h,
    left: control.left - seen.left - gap - edge - w,
    right: seen.left + seen.w - control.right - gap - edge - w,
  };
  let side = (clear && (panel.dataset.side as Side | undefined)) || asked;
  // On a phone there is no room beside a field, only above and below it.
  if (clear && room.left < 0 && room.right < 0 && (side === "left" || side === "right")) side = "bottom";
  // The other side when this one is too small, unless that one is smaller still.
  const to = room[side] < 0 && room[OTHER[side]] > room[side] ? OTHER[side] : side;
  if (clear) {
    panel.style.setProperty("--room", `${Math.max(0, to === "top" || to === "bottom" ? room[to] + h : seen.h - 2 * edge)}px`);
    h = panel.offsetHeight;
    panel.scrollTop = scrolled;
  }
  const upright = to === "top" || to === "bottom";
  // Written right to left, a line starts at its right end.
  const swap = upright && align !== "center" && getComputedStyle(panel).direction === "rtl";
  const at = swap ? (align === "start" ? "end" : "start") : align;
  // Along the control's edge, and then slid until it is on the screen.
  const along = (start: number, end: number, size: number, from: number, screen: number) =>
    Math.max(from, Math.min(at === "start" ? start : at === "end" ? end - size : (start + end - size) / 2, from + screen - size));
  const x = upright ? along(control.left, control.right, w, seen.left, seen.w) : to === "left" ? control.left - gap - w : control.right + gap;
  const y = upright ? (to === "top" ? control.top - gap - h : control.bottom + gap) : along(control.top, control.bottom, h, seen.top, seen.h);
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
    const seen = area(where.clear);
    // The whole height of what is in it, too: a longer list may need the other side, although the panel is full already.
    const inside = where.clear ? panel.scrollHeight : 0;
    const now = [c.left, c.top, c.width, c.height, panel.offsetWidth, panel.offsetHeight, inside, seen.left, seen.top, seen.w, seen.h].join();
    if (now !== last) place(panel, c, where);
    last = now;
    frame = requestAnimationFrame(look);
  };
  look();
  return () => cancelAnimationFrame(frame);
}
