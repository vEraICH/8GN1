import * as React from "react";
import { newHolder, native, shown, whenShown } from "./top-layer";

/* Where the toasts are in the page. They lie in one frame. It stands where the `ToastViewport` is written, and while a dialog
   is open it goes into that dialog: a page behind a dialog cannot be pressed, and neither could a toast there. */

/** Tells `ToasterProvider` that a toast is out of the page. */
export const GoneContext = React.createContext<() => void>(() => {});

/** Not hidden, in either way of hiding. The browser's own question leaves `visibility` out. */
const seen = (el: HTMLElement) => getComputedStyle(el).visibility !== "hidden" && el.checkVisibility?.() !== false;

/** The dialog in front, if one is open. Not a panel, which has the same role. */
function openDialog(frame: HTMLElement) {
  const found = frame.ownerDocument.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"], dialog[open]');
  return [...found]
    .filter((el) => !el.matches('[popover], [data-8gn1-popover-content], [data-state="closed"]') && !el.closest('[aria-hidden="true"], [inert]') && seen(el))
    .pop();
}

/** The frame, where `slot` is. It has no box of its own. A dialog takes a press in it as one inside: React tells the events of
 *  a portal also to what is around it in the page. So let every event go its way. */
export function useFrame(slot: React.RefObject<HTMLElement | null>, layout: typeof React.useLayoutEffect) {
  const [frame, setFrame] = React.useState<HTMLElement | null>(null);
  layout(() => {
    const home = slot.current!;
    const el = newHolder();
    home.append(el);
    setFrame(el);
    return () => {
      el.remove();
      setFrame(null);
    };
  }, [slot]);
  return frame;
}

/** Puts the frame where it belongs now, and shows the toasts above everything there. */
function settle(frame: HTMLElement, slot: HTMLElement, region: HTMLElement) {
  const dialog = openDialog(frame);
  const page = frame.ownerDocument;
  if (frame.parentElement !== (dialog ?? slot)) {
    const had = !dialog && frame.contains(page.activeElement) ? (page.activeElement as HTMLElement) : null;
    // They are there already: they do not come in a second time.
    region.setAttribute("data-still", "");
    // First in the dialog, because a dialog may space and rule off everything but its last one.
    if (dialog) {
      // A dialog that opens gives the focus to its first control, a moment from now. That must be its own.
      frame.setAttribute("inert", "");
      dialog.prepend(frame);
      requestAnimationFrame(() => setTimeout(() => frame.removeAttribute("inert")));
    } else {
      frame.removeAttribute("inert");
      slot.append(frame);
    }
    raise(region)(); // Asked for good below: one question waits at a time, and it can be taken back.
    region.getBoundingClientRect();
    region.removeAttribute("data-still");
    had?.focus({ preventScroll: true });
  }
  // Set by a dialog that opened, for everything beside it.
  if (region.hasAttribute("aria-hidden")) region.removeAttribute("aria-hidden");
  return raise(region);
}
const raise = (region: HTMLElement): (() => void) => {
  if (!region.hasAttribute("popover")) return () => {};
  // Without the feature it is an ordinary box above the page.
  if (!native()) region.removeAttribute("popover");
  else return whenShown(region);
  return () => {};
};

/** Keeps it there while there are toasts, whatever opens and closes meanwhile. `unfocused` hears that the focus is not in
 *  it, because not every browser tells so when what had the focus is taken out of the page. */
export function keepSettled(frame: HTMLElement, slot: HTMLElement, region: HTMLElement, unfocused: () => void) {
  let takeBack = () => {};
  const look = () => {
    takeBack();
    takeBack = settle(frame, slot, region);
    if (!region.contains(frame.ownerDocument.activeElement)) unfocused();
  };
  look();
  const watch = new MutationObserver(look);
  watch.observe(frame.ownerDocument.body, { childList: true, subtree: true, attributeFilter: ["data-state", "open", "aria-hidden", "inert", "hidden", "role"] });
  return () => {
    watch.disconnect();
    takeBack();
    if (shown(region)) region.hidePopover();
    if (frame.parentElement !== slot && slot.isConnected) slot.append(frame);
  };
}

const STOPS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]';
/** What the Tab key reaches in `el`, in order. */
export const stopsIn = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>(STOPS)].filter((stop) => stop.tabIndex >= 0 && !stop.matches(":disabled") && !stop.closest("[inert]") && seen(stop));

/** What a screen reader says for a toast: its parts one after the other, and an action by its `altText`. */
export function spoken(toast: HTMLElement) {
  const copy = toast.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"], [data-8gn1-toast-close]').forEach((el) => el.remove());
  copy.querySelectorAll<HTMLElement>("[data-toast-alt]").forEach((el) => (el.textContent = el.dataset.toastAlt!));
  return [...copy.childNodes]
    .map((part) => part.textContent?.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .map((words) => (/[.!?…]$/.test(words!) ? words : `${words}.`))
    .join(" ");
}

/** Lets a toast glide from where it was seen to where it stands now. The time and the curve are the theme's. */
export function glide(el: HTMLElement, from: DOMRect) {
  if (el.dataset.state === "closed" || el.dataset.swipe) return;
  el.removeAttribute("data-sliding");
  el.style.transition = "none";
  el.style.transform = "none";
  const to = el.getBoundingClientRect();
  const move = from.top - to.top;
  const wider = to.width ? from.width / to.width : 1;
  if (Math.abs(move) > 0.5 || Math.abs(wider - 1) > 0.005) {
    el.style.transform = `translateY(${move}px) scaleX(${wider})`;
    el.getBoundingClientRect(); // Two moments the browser can tell apart, or nothing moves.
    el.setAttribute("data-sliding", "");
    const done = (event: Event) => {
      if (event.target !== el) return;
      el.removeAttribute("data-sliding");
      el.removeEventListener("transitionend", done);
    };
    el.addEventListener("transitionend", done);
  }
  el.style.transition = "";
  el.style.transform = "";
}
