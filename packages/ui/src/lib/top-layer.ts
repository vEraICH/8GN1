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
