import { area } from "./place";
import { stopsIn } from "./toast-frame";

/* What a window over the page needs beside the browser's own `<dialog>`: which one is on top, and a page behind that
   stands still. */

/** The windows that are open, in the order they came. */
const open: HTMLDialogElement[] = [];
export const isTop = (el: HTMLDialogElement) => open.at(-1) === el;

/** Can this browser do it? A test's browser often cannot. Asked each time, because a server cannot know. */
const native = () => typeof HTMLDialogElement !== "undefined" && typeof HTMLDialogElement.prototype.showModal === "function";
export const isShown = (el: HTMLDialogElement) => el.hasAttribute("open");

/** Opens it, and the focus stays where it is in the window: on `at`, or nowhere. By itself the browser sends it to the first
 *  thing that can take it, and that may be a link, or not the field that asked for it. */
export function show(el: HTMLDialogElement, at: HTMLElement | null) {
  if (!native()) return el.setAttribute("open", "");
  el.removeAttribute("open");
  if (at) {
    // It has the focus already and must not lose it on the way, or it would hear that a person has left it.
    const asked = at.hasAttribute("autofocus");
    at.setAttribute("autofocus", "");
    el.showModal();
    if (!asked) at.removeAttribute("autofocus");
    return;
  }
  el.inert = true;
  el.showModal();
  el.inert = false;
}

/** Everything in the page beside this window is dead. The browser does it, and where it cannot, screen readers and tests
 *  are told at least. */
function alone(el: HTMLDialogElement) {
  if (native()) return () => {};
  const root = [...el.ownerDocument.body.children].find((child) => child.contains(el));
  const others = [...el.ownerDocument.body.children].filter((child) => child !== root && !child.hasAttribute("aria-hidden") && !child.matches("script, style"));
  for (const other of others) other.setAttribute("aria-hidden", "true");
  // The Tab key goes round in it. Heard last, after a menu in it that uses the key.
  const view = el.ownerDocument.defaultView!;
  const tab = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || event.defaultPrevented || !isTop(el)) return;
    const stops = stopsIn(el);
    const [from, to] = event.shiftKey ? [stops[0], stops.at(-1)] : [stops.at(-1), stops[0]];
    if (el.contains(el.ownerDocument.activeElement) && el.ownerDocument.activeElement !== from) return;
    event.preventDefault();
    to?.focus();
  };
  view.addEventListener("keydown", tab);
  return () => {
    view.removeEventListener("keydown", tab);
    for (const other of others) other.removeAttribute("aria-hidden");
  };
}

/** Can something between `from` and the window still scroll this way? */
function scrolls(from: EventTarget | null, x: number, y: number) {
  const sideways = Math.abs(x) > Math.abs(y);
  for (let el = from instanceof Element ? from : null; el && el !== el.ownerDocument.body; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (!/auto|scroll/.test(sideways ? style.overflowX : style.overflowY)) continue;
    const [at, seen, all, by] = sideways ? [Math.abs(el.scrollLeft), el.clientWidth, el.scrollWidth, style.direction === "rtl" ? x : -x] : [el.scrollTop, el.clientHeight, el.scrollHeight, -y];
    if (by > 0 ? at + seen < all - 1 : at > 0) return true;
  }
  return false;
}

/** What the keyboard of a phone has done since the first window opened: did it come, when did it last come or was it about
 *  to, and which window stood where before it had to move. */
const keys = { came: false, at: 0, moved: null as { el: HTMLElement; box: DOMRect; at: number } | null };
const lately = (at: number) => performance.now() - at < 1000;

/** Where this window stood a moment ago, when the keyboard has moved it. A finger may still be on its way there. */
export const stood = (el: HTMLElement) => (keys.moved?.el === el && lately(keys.moved.at) ? keys.moved.box : null);

/** The page behind does not scroll. Hidden overflow is enough at a desk. On iOS a finger still drags the page, so a
 *  finger that would move nothing in the window moves nothing at all. */
function still(page: Document) {
  const view = page.defaultView!;
  const html = page.documentElement;
  // What counts for the window is written on `html`, or else on `body`. On the other one it would only cut that box.
  const root = view.getComputedStyle(html).overflowY === "visible" ? page.body : html;
  const was = { x: root.style.overflowX, y: root.style.overflowY, room: page.body.style.paddingRight };
  const wide = html.clientWidth;
  root.style.overflow = "hidden";
  // The room of the scroll bar stays, or the page would jump sideways. Not with `scrollbar-gutter`: the shade does not reach
  // there, and a bright strip would stay beside the dimmed page.
  const bar = html.clientWidth - wide;
  if (bar > 0) page.body.style.paddingRight = `calc(${view.getComputedStyle(page.body).paddingRight} + ${bar}px)`;
  // iOS slides the page when a field takes the focus and the keyboard comes. Any other move is the client's, and stays.
  let place = [view.scrollX, view.scrollY] as const;
  let last = place;
  keys.came = false;
  keys.at = performance.now();
  const moved = () => {
    if (view.scrollX === last[0] && view.scrollY === last[1]) return;
    last = [view.scrollX, view.scrollY];
    if (!lately(keys.at)) place = last;
  };
  const focused = (event: FocusEvent) => {
    if (event.target instanceof Element && event.target.matches("input, textarea, [contenteditable]")) keys.at = performance.now();
  };
  let from = { x: 0, y: 0 };
  const start = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (touch) from = { x: touch.clientX, y: touch.clientY };
  };
  const move = (event: TouchEvent) => {
    const touch = event.touches[0];
    // Two fingers zoom, and a person who has zoomed in must reach the rest of the window.
    if (!touch || event.touches.length > 1 || (view.visualViewport?.scale ?? 1) > 1.01 || !event.cancelable) return;
    if (event.target instanceof HTMLInputElement && event.target.type === "range") return;
    if (!scrolls(event.target, touch.clientX - from.x, touch.clientY - from.y)) event.preventDefault();
  };
  page.addEventListener("scroll", moved);
  page.addEventListener("focusin", focused);
  page.addEventListener("touchstart", start, { capture: true, passive: true });
  page.addEventListener("touchmove", move, { capture: true, passive: false });
  return () => {
    moved();
    page.removeEventListener("scroll", moved);
    page.removeEventListener("focusin", focused);
    page.removeEventListener("touchstart", start, true);
    page.removeEventListener("touchmove", move, true);
    root.style.overflowX = was.x;
    root.style.overflowY = was.y;
    page.body.style.paddingRight = was.room;
    if (keys.came && (view.scrollX !== place[0] || view.scrollY !== place[1])) view.scrollTo({ left: place[0], top: place[1], behavior: "instant" });
  };
}

/** While the keyboard of a phone covers a part of the page, the window stands in the middle of the rest and is no taller.
 *  It gets `--seen`, the height there is, and `--middle`. Without a keyboard it has neither. */
function keepSeen(el: HTMLElement) {
  const view = el.ownerDocument.defaultView!;
  const seen = view.visualViewport;
  let frame = 0;
  let last = "";
  let slid = 0;
  const moves = () => {
    keys.moved = { el, box: el.getBoundingClientRect(), at: performance.now() };
  };
  const look = () => {
    view.cancelAnimationFrame(frame);
    const now = area(true);
    // Less is no keyboard: a scroll bar, or a part of the browser's own.
    if (view.innerHeight - now.h < 40) {
      if (last) moves();
      last = "";
      for (const name of ["--seen", "--middle"]) el.style.removeProperty(name);
      return;
    }
    const middle = now.top + now.h / 2;
    const put = () => el.style.setProperty("--middle", `${middle - slid}px`);
    if (last !== (last = `${now.top} ${now.h}`)) {
      moves();
      keys.came = true;
      keys.at = performance.now();
      slid = 0;
      el.style.setProperty("--seen", `${now.h}px`);
      put();
      // The browser has shown the field already, in a window that was taller.
      const field = el.ownerDocument.activeElement;
      if (field && field !== el && el.contains(field) && field.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom) field.scrollIntoView({ block: "nearest" });
    }
    // iOS slides the page to show a field, takes a fixed box along, and tells of it late. So it is asked in every frame.
    const off = () => {
      const is = el.getBoundingClientRect();
      return is.top + is.height / 2 - middle;
    };
    const far = off();
    if (Math.abs(far) > 1 && !el.getAnimations?.().length) {
      slid += far;
      put();
      // A client gave it a place of its own.
      if (Math.abs(off()) > 1) {
        slid = 0;
        put();
      }
    }
    frame = view.requestAnimationFrame(look);
  };
  look();
  seen?.addEventListener("resize", look);
  return () => {
    view.cancelAnimationFrame(frame);
    seen?.removeEventListener("resize", look);
  };
}

let release: (() => void) | null = null;

/** This window is open now. Returns the function that ends it. */
export function takeOver(el: HTMLDialogElement) {
  if (!open.length) release = still(el.ownerDocument);
  open.push(el);
  const others = alone(el);
  const fitted = keepSeen(el);
  return () => {
    others();
    fitted();
    open.splice(open.indexOf(el), 1);
    if (open.length) return;
    release?.();
    release = null;
  };
}
