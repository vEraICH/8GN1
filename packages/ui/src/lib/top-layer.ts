import * as React from "react";

/* What every overlay needs to stand on the browser's own popover. */

/** Can this browser do it? Asked each time, because a server cannot know. */
export const native = () => typeof HTMLElement.prototype.showPopover === "function";
export const shown = (el: HTMLElement) => native() && el.matches(":popover-open");

/** Where a panel may lie in the page. It must be inside the dialog or the panel that its control is in, or it could not be
 *  reached, and inside the control's region, so that it takes over its density and its theme. Not right beside the
 *  control: that may be in the middle of a sentence, where no box may stand. */
const REGION = '[data-density], [data-theme], dialog, [role="dialog"], [role="alertdialog"], [popover]';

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
