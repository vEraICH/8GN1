"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { keepPlaced, useClientLayoutEffect } from "@8gn1/ui/plugin";

/** The list that "/" opens, in both modes. The focus stays in the text: the text points at the option that is chosen. */
export type SlashOption = { id: string; label: string; hint?: string; Icon?: () => React.ReactElement };

export const slashOptionId = (listId: string, option: SlashOption) => `${listId}-${option.id}`;

/** Where the "/" stands on the screen: the line it is in, and the box of the text. */
export type SlashAt = { x: number; top: number; bottom: number; around: { left: number; right: number } };

/** Under the line of the "/", or above it where there is less room below. It begins at the "/", goes the way the text goes
 *  and stays inside the text's box. It stays in what is seen while a phone's keyboard is up, and scrolls there. The
 *  browser draws it above the page: a dialog or a part that scrolls would cut it, and Enter would choose from a list
 *  that nobody sees. */
export function SlashList({ id, options, index, onChoose, onLeave, at }: {
  id: string;
  options: SlashOption[];
  index: number;
  onChoose: (option: SlashOption) => void;
  /** The Escape key: the list goes, and what was typed stays. */
  onLeave: () => void;
  /** Asked in every frame. Null when it cannot be said just now: then the list stays. */
  at: () => SlashAt | null;
}) {
  const own = React.useRef<HTMLUListElement>(null);
  const where = React.useRef(at);
  where.current = at;
  useClientLayoutEffect(() => {
    const list = own.current!;
    // Without the popover feature it is a box like any other. The attribute alone would hide it in a browser that only
    // half has it.
    if ("showPopover" in list) {
      list.setAttribute("popover", "manual");
      if (!list.matches(":popover-open")) list.showPopover();
    }
    let last = new DOMRect();
    const line = {
      getBoundingClientRect: () => {
        const it = where.current();
        if (!it) return last;
        const { x, top, bottom, around } = it;
        const width = list.offsetWidth;
        const rtl = getComputedStyle(list).direction === "rtl";
        const start = rtl ? Math.min(around.right, Math.max(x, around.left + width)) : Math.max(around.left, Math.min(x, around.right - width));
        return (last = new DOMRect(start, top, 0, bottom - top));
      },
    };
    return keepPlaced(list, line, { side: "bottom", align: "start", gap: 4, clear: true });
  }, []);
  // Escape closes only the list. A dialog around it hears the key on the document, before the text does, and would close.
  const leave = React.useRef(onLeave);
  leave.current = onLeave;
  useClientLayoutEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      leave.current();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  // In a list that scrolls, the chosen one is seen.
  useClientLayoutEffect(() => {
    const list = own.current!;
    const option = list.querySelector<HTMLElement>("[aria-selected=true]");
    if (option) list.scrollTop = Math.max(option.offsetTop + option.offsetHeight - list.clientHeight, Math.min(option.offsetTop, list.scrollTop));
  }, [index, options.length]);
  return (
    <ul ref={own} id={id} role="listbox" aria-label="Insert a block" data-keys="" className="fixed inset-auto z-20 m-0 max-h-(--room) w-56 max-w-[100vw] overflow-y-auto corner-md border border-border bg-surface p-1 shadow-overlay">
      {options.map((option, i) => (
        <li
          key={option.id}
          id={slashOptionId(id, option)}
          role="option"
          aria-selected={i === index}
          data-highlighted={i === index ? "" : undefined}
          onMouseDown={(event) => {
            event.preventDefault(); // the text keeps the focus
            onChoose(option);
          }}
          className={cn("flex cursor-pointer items-baseline justify-between gap-2 corner-sm px-2 py-1 text-small role-default", i === index && "bg-hover forced-chosen", "keyed-ring")}
        >
          {option.Icon ? (
            <span className="flex items-center gap-2 [&_svg]:size-4">
              <option.Icon />
              {option.label}
            </span>
          ) : (
            <span>{option.label}</span>
          )}
          {option.hint ? <code className="font-mono text-caption role-subtle">{option.hint}</code> : null}
        </li>
      ))}
    </ul>
  );
}

/** What of a text box decides where a letter stands in it. */
const MEASURES = ["direction", "fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "fontVariant", "fontFeatureSettings", "fontKerning", "letterSpacing", "wordSpacing", "textTransform", "textIndent", "textAlign", "tabSize", "lineHeight", "whiteSpace", "overflowWrap", "wordBreak", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"] as const;

/** Where the letter at `at` stands in a text box, which tells nobody: its text is set again, out of sight, in a box of the
 *  same measures. It is asked in every frame, so that is done again only when the text or the width has changed. */
export function boxAt() {
  let last = "";
  let spot = { left: 0, top: 0, width: 0, height: 0 };
  return (box: HTMLTextAreaElement, at: number): SlashAt => {
    const style = getComputedStyle(box);
    // To the end of its line: the word it stands in may wrap, and takes it along.
    const end = box.value.indexOf("\n", at);
    const text = box.value.slice(0, end < 0 ? undefined : end);
    const now = [at, box.clientWidth, style.fontSize, style.direction, text].join("\n");
    if (now !== last) {
      last = now;
      const page = box.ownerDocument;
      const copy = page.createElement("div");
      for (const name of MEASURES) copy.style[name] = style[name];
      Object.assign(copy.style, { position: "absolute", top: "0", left: "0", visibility: "hidden", boxSizing: "border-box", width: `${box.clientWidth}px` });
      const letter = page.createElement("span");
      letter.textContent = text.slice(at, at + 1);
      copy.append(text.slice(0, at), letter, text.slice(at + 1));
      page.body.append(copy);
      spot = { left: letter.offsetLeft, top: letter.offsetTop, width: letter.offsetWidth, height: letter.offsetHeight };
      copy.remove();
    }
    const around = box.getBoundingClientRect();
    const x = around.left + box.clientLeft + spot.left + (style.direction === "rtl" ? spot.width : 0) - box.scrollLeft;
    const top = around.top + box.clientTop + spot.top - box.scrollTop;
    return { x, top, bottom: top + spot.height, around };
  };
}
