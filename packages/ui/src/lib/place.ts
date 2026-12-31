import { inSight } from "./in-sight";
import { fitPanel, isFitted } from "./panel";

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

/** A panel that is cut to the room beside its control is left at least this high, in rem. Where there is less room, it lies
 *  over its control: a slit of a few pixels serves nobody. */
const LEAST = 8;

/** What can be seen of the window. The keyboard of a phone lies on top of the page and makes only this one smaller. A
 *  person who zooms in makes it smaller too, and then it does not count.
 *
 *  Where it begins is counted from the page and not read from `offsetTop`: when iOS 18 slides the page for the keyboard,
 *  the places of all elements are already counted from the edge that is seen, and `offsetTop` still names the slide. */
export function area(clear?: boolean) {
  const seen = clear ? window.visualViewport : null;
  if (seen && Math.abs(seen.scale - 1) < 0.01) return { left: seen.pageLeft - window.scrollX, top: seen.pageTop - window.scrollY, w: seen.width, h: seen.height };
  return { left: 0, top: 0, w: document.documentElement.clientWidth, h: window.innerHeight };
}

/** A keyboard covers so much of the window, at least. Less is a scroll bar, or a part of the browser's own. */
export const keyboardUp = () => window.innerHeight - area(true).h >= 40;

/** The controls that a phone's keyboard comes for. */
const TYPED = 'textarea, [contenteditable]:not([contenteditable="false"]), input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range], [type=color], [type=file], [type=image])';

/** A field in the panel is being written in, and the keyboard is up. Then every panel stands in what is seen, also away
 *  from its control: what cannot be seen cannot be used. */
function written(panel: HTMLElement) {
  const at = panel.ownerDocument.activeElement;
  return !!at && at !== panel && panel.contains(at) && at.matches(TYPED) && keyboardUp();
}

/** Where a panel stood when the keyboard moved it, a moment ago. A finger may still be on its way there. */
const before = new WeakMap<Element, { box: DOMRect; at: number }>();
export function stood(panel: Element) {
  const was = before.get(panel);
  return was && performance.now() - was.at < 1000 ? was.box : null;
}

const OTHER = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

function place(panel: HTMLElement, control: DOMRect, { side: asked, align, gap, clear }: Place, up: boolean) {
  const seen = area(clear || up);
  const edge = clear ? gap : 0;
  // It is let out to its own size for a moment, and that takes it, and each list in it, back to the start.
  const scrolled = [panel, ...(isFitted(panel) ? panel.querySelectorAll("*") : [])]
    .filter((it) => it.scrollTop || it.scrollLeft)
    .map((it) => [it, it.scrollLeft, it.scrollTop] as const);
  if (clear) {
    panel.style.removeProperty("--room");
    panel.style.setProperty("--beside", `${control.width}px`);
  }
  fitPanel(panel, seen.w, { list: clear });
  const w = panel.offsetWidth;
  let h = panel.offsetHeight;
  const room = {
    top: control.top - seen.top - gap - edge - h,
    bottom: seen.top + seen.h - control.bottom - gap - edge - h,
    left: control.left - seen.left - gap - edge - w,
    right: seen.left + seen.w - control.right - gap - edge - w,
  };
  let side = (clear && (panel.dataset.side as Side | undefined)) || asked;
  // On a phone there is no room beside a control, only above and below it.
  if (room.left < 0 && room.right < 0 && (side === "left" || side === "right")) side = "bottom";
  // The other side when this one is too small, unless that one is smaller still.
  const to = room[side] < 0 && room[OTHER[side]] > room[side] ? OTHER[side] : side;
  if (clear) {
    panel.style.setProperty("--room", `${Math.max(0, to === "top" || to === "bottom" ? room[to] + h : seen.h - 2 * edge)}px`);
    h = panel.offsetHeight;
  }
  const upright = to === "top" || to === "bottom";
  // A panel for a phone's keyboard limits its own height, by `--room`.
  if (!clear) {
    const least = LEAST * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    const most = upright && room[to] < 0 ? Math.max(room[to] + h, Math.min(least, seen.h)) : seen.h;
    fitPanel(panel, seen.w, { height: most });
    h = panel.offsetHeight;
  }
  for (const [it, left, top] of scrolled) [it.scrollLeft, it.scrollTop] = [left, top];
  // Written right to left, a line starts at its right end.
  const swap = upright && align !== "center" && getComputedStyle(panel).direction === "rtl";
  const at = swap ? (align === "start" ? "end" : "start") : align;
  // Along the control's edge, and then slid until it is on the screen.
  const along = (start: number, end: number, size: number, from: number, screen: number) =>
    Math.max(from, Math.min(at === "start" ? start : at === "end" ? end - size : (start + end - size) / 2, from + screen - size));
  const x = upright ? along(control.left, control.right, w, seen.left, seen.w) : to === "left" ? control.left - gap - w : control.right + gap;
  let y = upright ? (to === "top" ? control.top - gap - h : control.bottom + gap) : along(control.top, control.bottom, h, seen.top, seen.h);
  // It goes out of the window with its control, but not by itself. A panel that is written in stays where it is seen.
  if (!clear && upright && (up || (control.bottom > seen.top && control.top < seen.top + seen.h))) y = Math.max(seen.top, Math.min(y, seen.top + seen.h - h));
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
  const from = upright
    ? { x: (control.left + control.right) / 2 - x, y: to === "top" ? h : 0 }
    : { x: to === "left" ? w : 0, y: (control.top + control.bottom) / 2 - y };
  panel.style.transformOrigin = upright ? `${from.x}px ${to === "top" ? "100%" : "0%"}` : `${to === "left" ? "100%" : "0%"} ${from.y}px`;
  return { x, y, from };
}

/** How far the panel stands from where it was put. A slide of iOS for its keyboard takes a fixed box along, and leaves its
 *  numbers as they were. The opening movement draws the panel smaller, and that is taken out. */
function drift(panel: HTMLElement, { x, y, from }: ReturnType<typeof place>) {
  const is = panel.getBoundingClientRect();
  const drawn = is.width / panel.offsetWidth;
  if (!(drawn > 0) || panel.style.position === "static") return { x: 0, y: 0 };
  return { x: is.left - from.x * (1 - drawn) - x, y: is.top - from.y * (1 - drawn) - y };
}
const far = ({ x, y }: { x: number; y: number }) => Math.abs(x) > 1 || Math.abs(y) > 1;

/** Places the panel now, and again whenever it, its control or the window is not as it was. It looks once in every
 *  frame, so it does not matter why: a scroll, a line of text that arrives above, a control that grows. Returns the
 *  function that ends it. */
export function keepPlaced(panel: HTMLElement, control: Pick<Element, "getBoundingClientRect">, where: Place) {
  let frame = 0;
  let last = "";
  let put: ReturnType<typeof place>;
  let slid = { x: 0, y: 0 };
  let height = 0;
  // Something else holds the panel where it is, such as a class of the client's. Then it is left there.
  let held = false;
  // It stood in what is seen for a keyboard, at the last look.
  let wasUp = false;
  const move = () => {
    panel.style.left = `${put.x - slid.x}px`;
    panel.style.top = `${put.y - slid.y}px`;
  };
  const look = () => {
    const c = control.getBoundingClientRect();
    // A press on a button in it takes the focus from the field before the keyboard has gone. It stays until then, or the
    // press would end beside it.
    const up = !where.clear && (written(panel) || (wasUp && panel.contains(panel.ownerDocument.activeElement) && keyboardUp()));
    const seen = area(where.clear || up);
    // The whole height of what is in it, too: a longer list may need the other side, although the panel is full already.
    const inside = where.clear ? panel.scrollHeight : 0;
    const now = [c.left, c.top, c.width, c.height, panel.offsetWidth, panel.offsetHeight, inside, seen.left, seen.top, seen.w, seen.h, up].join();
    if (now !== last) {
      const box = up || wasUp ? panel.getBoundingClientRect() : null;
      // A window that has become lower, by a keyboard or a turn, may cut off the field that has the focus. When a keyboard
      // that is up grows, it is only kept in sight for a person who sees it: one who has scrolled away is reading. Asked
      // before the panel is placed, so that it says how it was.
      const had = panel.ownerDocument.activeElement as HTMLElement | null;
      const bring = height > seen.h && !!had && had !== panel && panel.contains(had) && (!(up && wasUp) || inSight(had, panel));
      put = place(panel, c, where, up);
      if (far(slid)) move();
      if (box && (Math.abs(panel.getBoundingClientRect().top - box.top) > 1)) before.set(panel, { box, at: performance.now() });
      wasUp = up;
      if (bring && panel.scrollHeight > panel.clientHeight) had.scrollIntoView({ block: "nearest" });
      height = seen.h;
    }
    last = now;
    const off = held ? { x: 0, y: 0 } : drift(panel, put);
    if (far(off)) {
      slid = { x: slid.x + off.x, y: slid.y + off.y };
      move();
      held = far(drift(panel, put));
      if (held) {
        slid = { x: 0, y: 0 };
        move();
      }
    }
    frame = requestAnimationFrame(look);
  };
  look();
  return () => cancelAnimationFrame(frame);
}
