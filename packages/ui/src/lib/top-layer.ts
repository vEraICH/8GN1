import * as React from "react";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/* What every overlay needs to stand on the browser's own popover. */

/** Can this browser do it? Asked each time, because a server cannot know. */
export const native = () => typeof HTMLElement.prototype.showPopover === "function";
export const shown = (el: HTMLElement) => native() && el.matches(":popover-open");

/** Where a panel may lie in the page. It must be inside the dialog or the panel that its control is in, or it could not be
 *  reached, and inside the control's region, so that it takes over its density and its theme. Not right beside the
 *  control: that may be in the middle of a sentence, where no box may stand. */
const REGION = '[data-density], [data-theme], dialog, [role="dialog"], [role="alertdialog"], [popover]';

/** The panel of a popover around the component: `undefined` where there is none, `null` until it is in the page. A dialog
 *  that is written in such a panel must lie in it in the page too, or the popover would take it for a place outside, close,
 *  and take the dialog with it. */
export const InPopover = React.createContext<HTMLElement | null | undefined>(undefined);

/* One press beside closes one thing, the upper one. The browser closes a `popover="auto"` on any press outside it, also
   one that only meant the menu or the list that lies over it, and nothing can stop that. So a popover that holds a part
   that opens over the page is `popover="manual"`: what closes it is then all ours. See popover.tsx. */

/** How a popover hears that it holds such a part. `null` outside a popover, and in a dialog. */
export const HeldIn = React.createContext<(() => void) | null>(null);

/** For the root of a part that opens over the page: the popover around it, if there is one, hears of it. */
export function useHolds() {
  const hold = React.useContext(HeldIn);
  useClientLayoutEffect(() => hold?.(), [hold]);
}

/** Is something open over this panel that a person has opened, and closes by itself? Not what only shows itself. A popover of
 *  the caller's own counts when the browser closes it. */
export const openAbove = (panel: Element) =>
  panel.querySelector(["popover", "dropdown-menu", "combobox", "dialog"].map((part) => `[data-8gn1-${part}-content][data-state="open"]`).join()) !== null ||
  [...panel.querySelectorAll<HTMLElement>('[popover]:not([popover="manual"])')].some(shown);

/** The browser's own request to close: the way back of an Android phone. It asks its own popovers and dialogs, the upper one
 *  first, and one that only we close must stand in that row too: else the way back takes the dialog around it, or leaves the
 *  page. A browser sends an Escape this way as well, and that one is heard as a key. Call `stop` when the panel closes. */
export function hearBack(panel: HTMLElement, close: () => void) {
  const view = panel.ownerDocument.defaultView as (Window & { CloseWatcher?: new () => EventTarget & { destroy: () => void } }) | null;
  let watcher: (EventTarget & { destroy: () => void }) | undefined;
  let escapes = false;
  // A window that loses the focus while the key is down never hears it come up. A field that loses it says nothing.
  const HEARD = ["keydown", "keyup", "blur"] as const;
  const key = (event: Event) => {
    if (event.type !== "blur" || event.target === event.currentTarget) escapes = event.type === "keydown" && (event as KeyboardEvent).key === "Escape";
  };
  const start = () => {
    if (!view?.CloseWatcher) return;
    watcher = new view.CloseWatcher();
    // It hears one request and is done. The next one hears the next, should the panel stay.
    watcher.addEventListener("close", () => {
      start();
      if (!escapes) return close();
      // One key sends one request. If its coming up is never heard, the next way back is one all the same.
      escapes = false;
    });
  };
  const stop = () => {
    watcher?.destroy();
    watcher = undefined;
    for (const type of HEARD) view?.removeEventListener(type, key, true);
  };
  return {
    start: () => {
      stop();
      escapes = false;
      for (const type of HEARD) view?.addEventListener(type, key, true);
      start();
    },
    stop,
  };
}

/** The fields that open something of the browser's own. Not every field: one that is only typed in needs no watching. */
const PICKERS = ["date", "datetime-local", "month", "week", "time", "color"].map((type) => `input[type="${type}"]`).join();

/** Tells whether the browser's own calendar is open over this panel. The browser closes it before the page hears of the press
 *  that closed it, so it is asked in every frame while a field of the panel has the focus: what counts is how it was a
 *  moment ago. A browser that cannot say, by `:open`, is not asked. Call `look` when the focus arrives somewhere, and `take`
 *  when a press or a key comes that may be for the calendar: it says so once for each opening. Safari may still call one open
 *  that the person has left, and the popover could then never be closed. A press in the panel may open it `anew`. */
export function watchCalendar(panel: HTMLElement) {
  const view = panel.ownerDocument.defaultView!;
  const can = view.CSS?.supports?.("selector(:open)") ?? false;
  let frame = 0;
  let open = false;
  let taken = false;
  /** The field of the panel that has the focus and may open something of the browser's own. */
  const picker = () => {
    const at = panel.ownerDocument.activeElement;
    return can && at && panel.contains(at) && at.matches(PICKERS) ? at : null;
  };
  const look = () => {
    view.cancelAnimationFrame(frame);
    const at = picker();
    open = false;
    if (!at) return void (taken = false);
    open = at.matches(":open");
    if (!open) taken = false;
    frame = view.requestAnimationFrame(look);
  };
  look();
  const take = () => {
    // The field is asked too: a busy machine draws no frame for a while, and the last one may be older than the calendar.
    const is = open || !!picker()?.matches(":open");
    const first = is && !taken;
    taken = is;
    return first;
  };
  const anew = () => void (taken = false);
  // A key may open it too, and Safari's engine can give a date field the focus and say nothing of it. Not Escape: that one is
  // for `take`.
  const key = (event: KeyboardEvent) => void (event.key !== "Escape" && look());
  panel.addEventListener("keydown", key);
  const stop = () => {
    view.cancelAnimationFrame(frame);
    panel.removeEventListener("keydown", key);
  };
  return { look, take, anew, stop };
}

/** Does `act`, which shows this panel. What is open in it would then lie under it, or be closed with it, so each is shown
 *  again, over it. It happens in one go, so nobody sees it and no browser tells that anything closed. One that `closes`
 *  stays closed, and says so. */
export function underneath(panel: HTMLElement, act: () => void, closes?: (inner: Element) => boolean) {
  const inner = native() ? [...panel.querySelectorAll<HTMLElement>("[popover]")].filter(shown) : [];
  act();
  for (const it of inner) {
    if (shown(it)) it.hidePopover();
    if (!closes?.(it)) it.showPopover();
  }
}

/** A holder for a panel, without a box. */
export function newHolder() {
  const el = document.createElement("div");
  el.style.display = "contents";
  return el;
}

/** Puts the holder into the page. It goes first in the region, because a row spaces and rules off everything but its last
 *  one, and the control must not move when the panel comes. In a browser without the popover feature it goes to the end
 *  of the page. With `within` it stays in the region there too, right behind its control: a dialog may let it be no more
 *  than a box in its own text, and then that is where it must stand. */
export function layIn(holder: HTMLElement, control: HTMLElement | null, within = false) {
  const page = control?.ownerDocument ?? document;
  const found = native() || within ? control?.closest(REGION) : null;
  const region = found === page.documentElement || found === page.body ? null : found;
  if (!region) page.body.append(holder);
  else if (native()) region.prepend(holder);
  else control!.after(holder);
}

/** A holder that is in the page while the panel is there, and nothing before that. For `within` see `layIn`. */
export function useHolder(there: boolean, control: React.RefObject<HTMLElement | null>, within = false) {
  const [holder, setHolder] = React.useState<HTMLElement | null>(null);
  useClientLayoutEffect(() => {
    if (!there) return;
    const el = newHolder();
    layIn(el, control.current, within);
    setHolder(el);
    return () => {
      el.remove();
      setHolder(null);
    };
  }, [there, control, within]);
  return holder;
}

/** Shows a popover, and then does `then`. A browser refuses to show one while it is showing or hiding another, and it
 *  gives the focus back in the middle of that: what the focus opens is asked for in that same moment. Nothing tells us
 *  beforehand, so we ask, and when we are refused we ask once more as soon as the browser is done. Refused then too, or
 *  with its `button` gone meanwhile, it is not shown, and `refused` hears it, so that the state says what the page shows.
 *  Returns what takes the question back and undoes `then`: call it from the clean-up of the effect. Without the popover
 *  feature it only does `then`. */
export function whenShown(el: HTMLElement, then?: () => void | (() => void), { button, refused }: { button?: Element | null; refused?: () => void } = {}) {
  let later: ReturnType<typeof setTimeout> | undefined;
  let undo: void | (() => void);
  const show = () => {
    if (native() && !shown(el)) el.showPopover();
    undo = then?.();
  };
  try {
    show();
  } catch (error) {
    if ((error as Error).name !== "InvalidStateError" || !el.isConnected) throw error;
    // In a task of its own: a microtask still runs inside the hiding.
    later = setTimeout(() => {
      if (!el.isConnected || (button && !button.isConnected)) return refused?.();
      try {
        show();
      } catch (again) {
        refused?.();
        throw again;
      }
    });
  }
  return () => {
    clearTimeout(later);
    undo?.();
  };
}

/** One ref for ours and the caller's. */
export function useBoth<T>(ours: React.RefObject<T | null>, theirs: React.ForwardedRef<T>) {
  return React.useCallback(
    (node: T | null) => {
      (ours as { current: T | null }).current = node;
      if (typeof theirs === "function") theirs(node);
      else if (theirs) theirs.current = node;
    },
    [ours, theirs],
  );
}
