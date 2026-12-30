"use client";

import * as React from "react";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

/* The frame a table lies in. It scrolls sideways when the table is wider. While it can scroll, it is a stop of the Tab
   key, so that the keys reach what is not seen, and a group with the table's own name
   (docs/conventions/parts-that-scroll.md). While it cannot, it is none of the three. */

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
  const again = React.useRef(() => {});
  useClientLayoutEffect(() => {
    const el = frame.current!;
    const table = el.querySelector(":scope > table") as HTMLTableElement;
    const look = () => {
      const over = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      // While it has the focus it stays a stop, or the focus would be lost to the page.
      const focused = el.ownerDocument.activeElement === el;
      const name = over || focused ? nameOf(table, made) : {};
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
      className="relative w-full overflow-x-auto corner-md border border-border focus-ring-inside"
      {...(stop && { tabIndex: 0, role: "group", "data-8gn1-scroll-stop": "", ...stop })}
      onBlur={(event) => event.target === event.currentTarget && again.current()}
    >
      {children}
    </div>
  );
}
