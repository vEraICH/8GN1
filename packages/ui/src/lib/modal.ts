import { inSight } from "./in-sight";
import { keepFocus } from "./keep-focus";
import { area, keyboardUp } from "./place";
import { stopsIn } from "./toast-frame";
import { shown, watchCalendar, whenShown } from "./top-layer";

/* What a window over the page needs beside the browser's own `<dialog>`: which one is on top, what closes it, and a page
   behind that stands still. The `Dialog` stands on it, and the navigation of a `Shell` on a phone. */

/** The windows that are open, in the order they came. */
const open: HTMLDialogElement[] = [];
const isTop = (el: HTMLDialogElement) => open.at(-1) === el;

/** Can this browser do it? A test's browser often cannot. Asked each time, because a server cannot know. */
const native = () => typeof HTMLDialogElement !== "undefined" && typeof HTMLDialogElement.prototype.showModal === "function";
export const isShown = (el: HTMLDialogElement) => el.hasAttribute("open");

/** Safari closes a panel for a window and tells nobody. This says it as the others do. */
function tellClosed(panel: HTMLElement) {
  if (!panel.isConnected || shown(panel)) return;
  for (const type of ["beforetoggle", "toggle"]) panel.dispatchEvent(Object.assign(new Event(type), { oldState: "open", newState: "closed" }));
}

/** The popovers that a window closes: those the browser closes by itself, and ours that hold a menu or the like. */
const HELD = "[data-8gn1-popover-held]";
const CLOSED_BY_A_WINDOW = `[popover]:not([popover="manual"]), ${HELD}`;

/** Opens it, and the focus stays where it is in the window: on `at`, or nowhere. By itself the browser sends it to the first
 *  thing that can take it, and that may be a link, or not the field that asked for it.
 *
 *  `showModal()` also closes each panel that the browser closes by itself. One that lies in this window was drawn open before
 *  the window was one, and is shown again, in the same moment, so no browser tells anybody of it. One that lies outside stays
 *  closed. Chromium and Firefox say so to it, Safari does not, and it would still count as open. */
export function show(el: HTMLDialogElement, at: HTMLElement | null) {
  if (!native()) return el.setAttribute("open", "");
  const page = el.ownerDocument;
  // Also a popover of ours that only we close, unless the window lies in it.
  const panels = [...page.querySelectorAll<HTMLElement>(CLOSED_BY_A_WINDOW)].filter((it) => shown(it) && !it.contains(el));
  const told = new Set<EventTarget | null>();
  const hear = (event: Event) => void told.add(event.target);
  page.addEventListener("beforetoggle", hear, true);
  el.removeAttribute("open");
  // The browser would leave ours open, so they are closed here, and before the window takes the focus. With one of ours, all
  // are closed here, the inner ones first, so that they are told in the order a browser keeps.
  if (panels.some((panel) => panel.matches(HELD))) for (const panel of [...panels].reverse()) if (shown(panel)) panel.hidePopover();
  // A field in a panel of this window cannot take the focus until the panel is back.
  if (at && !panels.some((panel) => el.contains(panel) && panel.contains(at))) {
    // It has the focus already and must not lose it on the way, or it would hear that a person has left it.
    const asked = at.hasAttribute("autofocus");
    at.setAttribute("autofocus", "");
    el.showModal();
    if (!asked) at.removeAttribute("autofocus");
  } else {
    el.inert = true;
    el.showModal();
    el.inert = false;
  }
  page.removeEventListener("beforetoggle", hear, true);
  const shut = panels.filter((it) => !shown(it));
  // The outer ones come first in the page, and are shown before those in them. They are told after those in them, as a
  // browser does it: an outer one that goes takes the inner one along, and nobody would tell that one.
  for (const panel of shut) if (el.contains(panel)) whenShown(panel);
  for (const panel of shut.reverse()) if (!el.contains(panel) && !told.has(panel)) setTimeout(() => tellClosed(panel));
  if (at && page.activeElement !== at) at.focus({ preventScroll: true });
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
const stood = (el: HTMLElement) => (keys.moved?.el === el && lately(keys.moved.at) ? keys.moved.box : null);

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
    if (!keyboardUp()) {
      if (last) moves();
      last = "";
      for (const name of ["--seen", "--middle"]) el.style.removeProperty(name);
      return;
    }
    const middle = now.top + now.h / 2;
    const put = () => el.style.setProperty("--middle", `${middle - slid}px`);
    const was = last;
    if (was !== (last = `${now.top} ${now.h}`)) {
      const field = el.ownerDocument.activeElement;
      // The field is brought into sight when the keyboard comes, and after that only if it was seen: a person who has
      // scrolled away from it is reading. Asked before the window takes its new height, so that it says how it was.
      const bring = field instanceof HTMLElement && field !== el && el.contains(field) && (!was || inSight(field, el));
      moves();
      keys.came = true;
      keys.at = performance.now();
      slid = 0;
      el.style.setProperty("--seen", `${now.h}px`);
      put();
      // The browser has shown the field already, in a window that was taller.
      if (bring && field.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom) field.scrollIntoView({ block: "nearest" });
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

/** This window is open now. `box` is what a person takes for the window, and the focus is left on it when what had it goes.
 *  Returns the function that ends it. */
export function takeOver(el: HTMLDialogElement, box: HTMLElement = el) {
  if (!open.length) release = still(el.ownerDocument);
  open.push(el);
  const others = alone(el);
  const fitted = keepSeen(el);
  const kept = keepFocus(box);
  return () => {
    kept();
    others();
    fitted();
    open.splice(open.indexOf(el), 1);
    if (open.length) return;
    release?.();
    release = null;
  };
}

/** Something the person has opened in the window, and closes with a press beside it. Not what only shows itself. */
const PANELS = '[popover]:not([role="tooltip"], [data-8gn1-hover-card-content], [data-8gn1-toast-viewport])';

/** The key ends a word that is being put together (Japanese, Chinese). Safari sends it a moment later and marks it with 229. */
const composing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;

interface Asked {
  /** It is open, as its owner says at this moment. */
  open: () => boolean;
  /** What is seen of the window, where that is not all of it. */
  box?: () => HTMLElement;
  /** The Escape key is about to close it. Prevent the event to keep it open. */
  escape?: (event: KeyboardEvent) => void;
  /** The person asks to close it, by a press or without one. */
  close: (press?: MouseEvent) => void;
  /** It has closed without asking: the browser did it, or a form with `method="dialog"`. */
  closed: () => void;
}

/** What closes a window: the Escape key, a press beside it, and the way back of an Android phone. Each closes one thing, the
 *  upper one. Returns the function that ends the listening. */
export function hearClose(el: HTMLDialogElement, asked: Asked) {
  const page = el.ownerDocument;
  const mine = () => asked.open() && isTop(el);
  // The browser's own calendar over a field of the window is one thing to close too, before the window (top-layer.ts).
  const calendar = watchCalendar(el);
  // Heard before a field in the window that uses the same key, and after the panels that lie over the window.
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || composing(event) || !mine()) return;
    // A window that is not ours lies above this one, or a panel that the browser closes by itself.
    const around = event.target instanceof Element ? event.target.closest("dialog") : null;
    if (around && around !== el) return;
    if ([...el.querySelectorAll<HTMLElement>(CLOSED_BY_A_WINDOW)].some(shown) || calendar.take()) return;
    asked.escape?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (!event.repeat) asked.close();
  };
  // Safari up to 18 sends `cancel` after an Escape that was for something else: a panel that it has closed, or a word that is
  // being written. While the key is down it is never the way back of a phone. Heard at the window, because a panel lets
  // the key go no further.
  const view = page.defaultView!;
  let escapes = false;
  const pressed = (event: KeyboardEvent) => {
    escapes = event.key === "Escape";
  };
  const released = () => {
    escapes = false;
  };
  // The way back of an Android phone. A file field in the window tells of its own `cancel` too.
  const cancel = (event: Event) => {
    if (event.target !== el) return;
    event.preventDefault();
    if (!escapes && mine()) asked.close();
  };
  const closed = (event: Event) => {
    if (event.target === el && !isShown(el) && asked.open()) asked.closed();
  };
  // A press that starts and ends on the shade. It is a part of the window for the browser, so its place decides.
  // `click`, because a press that is not over yet would go on to the page.
  const beside = (event: MouseEvent) => {
    if (event.target !== el) return event.target === page.body;
    const out = (box: DOMRect) => event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    const before = stood(el);
    return out((asked.box?.() ?? el).getBoundingClientRect()) && (!before || out(before));
  };
  let began = false;
  const down = (event: PointerEvent) => {
    // One press closes one thing: first what is open in the window.
    const out = beside(event);
    // A press in the window may open the calendar again.
    if (!out) calendar.anew();
    began = out && !calendar.take() && ![...el.querySelectorAll<HTMLElement>(PANELS)].some(shown);
  };
  // Asked of the finger and not of the click: a phone may move the place of its click to what it takes the press for.
  const up = (event: PointerEvent) => {
    began &&= beside(event);
  };
  const click = (event: MouseEvent) => {
    if (event.target !== event.currentTarget || !began || !mine()) return;
    began = false;
    asked.close(event);
  };
  view.addEventListener("keydown", pressed, true);
  view.addEventListener("keyup", released, true);
  view.addEventListener("blur", released);
  page.addEventListener("keydown", key, true);
  page.addEventListener("pointerdown", down, true);
  page.addEventListener("pointerup", up, true);
  el.addEventListener("click", click);
  page.body.addEventListener("click", click);
  el.addEventListener("cancel", cancel);
  el.addEventListener("close", closed);
  // Also on a press: WebKit can give a date field the focus and say nothing of it.
  el.addEventListener("focusin", calendar.look);
  el.addEventListener("click", calendar.look);
  return () => {
    calendar.stop();
    el.removeEventListener("focusin", calendar.look);
    el.removeEventListener("click", calendar.look);
    view.removeEventListener("keydown", pressed, true);
    view.removeEventListener("keyup", released, true);
    view.removeEventListener("blur", released);
    page.removeEventListener("keydown", key, true);
    page.removeEventListener("pointerdown", down, true);
    page.removeEventListener("pointerup", up, true);
    el.removeEventListener("click", click);
    page.body.removeEventListener("click", click);
    el.removeEventListener("cancel", cancel);
    el.removeEventListener("close", closed);
  };
}
