import * as React from "react";

/* What every overlay needs to stand on the browser's own popover. */

/** Can this browser do it? Asked each time, because a server cannot know. */
export const native = () => typeof HTMLElement.prototype.showPopover === "function";
export const shown = (el: HTMLElement) => native() && el.matches(":popover-open");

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
