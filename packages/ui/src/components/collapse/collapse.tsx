"use client";

import * as React from "react";
import { cn } from "../../lib/cn";

/** React 18 does not know `inert` and drops `true`, so it gets the attribute's empty string. React 19
 *  knows it as a boolean and reads an empty string as false, so it gets `true`. */
const INERT = (React.version.startsWith("18.") ? "" : true) as boolean;

/** A section that opens and closes with its content, instead of teleporting.
 *
 *  **This animates a layout property on purpose.** A collapse is a push along the vertical axis:
 *  the content below it really does move, and it is settled that no transform can fake a push.
 *  It earns the same exception the sidebar does — a deliberate, low-frequency, pointer-initiated
 *  action, never a keyboard path — and the duration scale already names collapses (`--duration-move`).
 *
 *  The technique is `grid-template-rows: 1fr → 0fr` over a clipped child, which needs no height
 *  measurement and therefore no JS on the animation path: the browser interpolates against the
 *  content's own height, so nothing has to be read back or hard-coded.
 *
 *  Children unmount once the exit has played, not when `open` flips. Every collapse in the product
 *  unmounted outright before this existed, and keeping rows mounted forever would turn "collapse a
 *  group you don't care about" from a way to shed DOM into a way to accumulate it. While the exit
 *  is still running the content is real but `inert` and `aria-hidden`, so the window where it is
 *  visually leaving is not a window where Tab and screen readers find phantom rows.
 */
export function Collapse({
  open,
  className,
  children,
}: {
  open: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = React.useState(open);

  React.useEffect(() => {
    // Re-opening mid-exit cancels the pending unmount; the stale transitionend is ignored below.
    if (open) setMounted(true);
  }, [open]);

  return (
    <div
      data-8gn1-collapse=""
      className={cn(
        "grid transition-[grid-template-rows] duration-[var(--duration-move)] ease-in-out",
        className,
      )}
      style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      aria-hidden={!open || undefined}
      inert={open ? undefined : INERT}
      // transitionend bubbles: a row's own hover transition finishing is not this collapse
      // finishing, and treating it as such would yank the content out mid-exit.
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && !open) setMounted(false);
      }}
    >
      {/* A ring needs 4 pixels around a part, and a part may stand at the very edge. With the keyboard in it the box that
          cuts is 4 pixels larger on each side, and nothing moves. It still cuts, so that it opens as it always does and
          what is too wide for it stays inside. */}
      <div className={cn("overflow-hidden", open && "has-[:focus-visible]:m-[-4px] has-[:focus-visible]:p-[4px]")}>{mounted ? children : null}</div>
    </div>
  );
}
