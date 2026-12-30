"use client";

import * as React from "react";
import { useClientLayoutEffect } from "../use-client-layout-effect";

/**
 * A box of written text that scrolls sideways: a block of code, or the frame of a table. While it can scroll, it is a
 * stop of the Tab key, so that the keys reach what is not seen, and a group with a name. While it cannot, it is none of
 * the three. This is the rule for every part of 8GN1 that scrolls.
 */
export function ScrollStop({ as: Part, name, className, children }: { as: "pre" | "div"; name: string; className: string; children?: React.ReactNode }) {
  const box = React.useRef<HTMLElement>(null);
  const [scrolls, setScrolls] = React.useState(false);
  const look = React.useCallback(() => {
    const el = box.current!;
    const over = el.scrollWidth > el.clientWidth + 1;
    // While it has the focus it stays a stop, or the focus would be lost to the page.
    setScrolls((was) => over || (was && el.ownerDocument.activeElement === el));
  }, []);
  // After each drawing: the words in it may have changed, and the box itself has the same size.
  useClientLayoutEffect(look);
  useClientLayoutEffect(() => {
    const el = box.current!;
    // Letters that arrive late are of another width.
    const fonts = el.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", look);
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(look);
    sizes?.observe(el);
    return () => {
      fonts?.removeEventListener("loadingdone", look);
      sizes?.disconnect();
    };
  }, [look]);
  return (
    <Part
      ref={box as React.Ref<never>}
      className={className}
      {...(scrolls && { tabIndex: 0, role: "group", "data-8gn1-scroll-stop": "", "aria-label": name })}
      onBlur={(event: React.FocusEvent) => event.target === event.currentTarget && look()}
    >
      {children}
    </Part>
  );
}
