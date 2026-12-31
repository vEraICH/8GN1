"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

/* The frame a table lies in. It scrolls sideways when the table is wider. While it can scroll, it is a stop of the Tab
   key, so that the keys reach what is not seen, and a group with the table's own name
   (docs/conventions/parts-that-scroll.md). While it cannot, it is none of the three.

   While columns are out of sight to one side, that side has a shade, so that the table does not end there on a clean
   line. It is the frame's own background: it lies behind the words, catches no press, makes no layer and says nothing to
   a screen reader. The head has a fill of its own and hides it, so the shade is seen beside the rows. With forced colours
   the browser takes a shade away, and the frame's line on that side is dashed. Left and right here are the screen's own
   sides, and which of them is cut is read from the direction. */

/* Written out whole: Tailwind finds a class only when it stands in the code in full. The colour is not a variable that each
   side sets: every cell inherits a variable, and the browser would work out all rows of a long table again at the first
   step of a scroll. Nor is a side switched by its size: Firefox now and then keeps the old picture then. */
const MORE =
  "bg-size-[--spacing(5)_100%] bg-position-[left,right] bg-no-repeat " +
  "data-more-left:[background-image:linear-gradient(to_right,var(--border-strong),transparent),none] data-more-right:[background-image:none,linear-gradient(to_left,var(--border-strong),transparent)] " +
  "data-more-left:data-more-right:[background-image:linear-gradient(to_right,var(--border-strong),transparent),linear-gradient(to_left,var(--border-strong),transparent)] " +
  "forced-colors:data-more-left:[border-left-style:dashed] forced-colors:data-more-right:[border-right-style:dashed]";

/** Which sides have columns out of sight. One pixel is what a browser's rounding leaves, and nothing to read: a table
 *  that is one pixel wider has no shade. */
function cutSides(el: HTMLElement) {
  const hidden = el.scrollWidth - el.clientWidth;
  // From right to left the frame starts at its right side, and scrolls to numbers below nothing. Safari lets a finger pull
  // it past its start, where the number has the other sign: nothing is out of sight there.
  const rtl = getComputedStyle(el).direction === "rtl";
  const gone = rtl ? -el.scrollLeft : el.scrollLeft;
  const start = gone > 1;
  const end = hidden - gone > 1;
  return rtl ? { left: end, right: start } : { left: start, right: end };
}

/** The name a screen reader takes for the table itself, as attributes that give the frame the same one. */
function nameOf(table: HTMLTableElement, made: string): React.AriaAttributes {
  const by = table.getAttribute("aria-labelledby");
  if (by) return { "aria-labelledby": by };
  const label = table.getAttribute("aria-label");
  if (label) return { "aria-label": label };
  const caption = table.caption;
  if (caption) {
    caption.id ||= made;
    return { "aria-labelledby": caption.id };
  }
  return table.title ? { "aria-label": table.title } : {};
}

export function TableFrame({ children }: { children: React.ReactNode }) {
  const frame = React.useRef<HTMLDivElement>(null);
  const made = React.useId();
  const [stop, setStop] = React.useState<React.AriaAttributes | null>(null);
  const [left, setLeft] = React.useState(false);
  const [right, setRight] = React.useState(false);
  const again = React.useRef(() => {});
  useClientLayoutEffect(() => {
    const el = frame.current!;
    const table = el.querySelector(":scope > table") as HTMLTableElement;
    const look = () => {
      const over = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      // While it has the focus it stays a stop, or the focus would be lost to the page.
      const focused = el.ownerDocument.activeElement === el;
      const name = over || focused ? nameOf(table, made) : {};
      const cut = cutSides(el);
      setLeft(cut.left);
      setRight(cut.right);
      // The caption may be drawn anew, or get an id of the app's own, and the frame would be named by nothing.
      if (table.caption) names.observe(table.caption, { attributeFilter: ["id"] });
      setStop((was) => {
        const next = over || (was !== null && focused) ? name : null;
        return JSON.stringify(was) === JSON.stringify(next) ? was : next;
      });
    };
    const names = new MutationObserver(look);
    names.observe(table, { childList: true, attributeFilter: ["aria-label", "aria-labelledby", "title"] });
    again.current = look;
    look();
    if (typeof ResizeObserver === "undefined") return () => names.disconnect();
    const sizes = new ResizeObserver(look);
    sizes.observe(el);
    sizes.observe(table);
    return () => {
      sizes.disconnect();
      names.disconnect();
    };
  }, [made]);
  return (
    // `relative`: a visually hidden heading (rule 1 of the table asks for one on a column of buttons) is placed
    // absolutely. Without a positioned frame it is not clipped by the frame's scrolling, and on a phone it makes
    // the whole page scroll sideways.
    <div
      ref={frame}
      data-8gn1-table-frame=""
      className={cn("relative w-full overflow-x-auto corner-md border border-border focus-ring-inside", MORE)}
      {...(left && { "data-more-left": "" })}
      {...(right && { "data-more-right": "" })}
      onScroll={() => again.current()}
      {...(stop && { tabIndex: 0, role: "group", "data-8gn1-scroll-stop": "", ...stop })}
      onBlur={(event) => event.target === event.currentTarget && again.current()}
    >
      {children}
    </div>
  );
}
