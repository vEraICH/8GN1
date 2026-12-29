"use client";

import * as React from "react";
import { Button, Hint, cn } from "@8gn1/ui";
import { useClientLayoutEffect } from "../use-client-layout-effect";

/* The row of tools inside the editor's frame: one stop for the Tab key, and the arrow keys move inside it. */

const TOOL = "[data-editor-tool]";
/** A small button has an area of 44 pixels to press on a phone. In a row it would lie over its neighbours, so it is as
 *  wide as the button, and as high as it was. */
export const TOUCH = "max-sm:after:w-full!";

/** A press with a mouse or a finger leaves the focus, and with it the selection and the keyboard on the screen, in the text. */
export const keepTheText = (event: React.MouseEvent) => event.preventDefault();

export function ToolRow({ className, children }: { className?: string; children: React.ReactNode }) {
  const row = React.useRef<HTMLDivElement | null>(null);
  const at = React.useRef<HTMLElement | null>(null);
  const focused = React.useRef(false); // the focus is on a tool
  const tools = () => [...row.current!.querySelectorAll<HTMLButtonElement>(TOOL)];
  const toolOf = (target: EventTarget | null) => (target instanceof Element && row.current?.contains(target) ? target.closest<HTMLElement>(TOOL) : null);

  /** One tool is reached by Tab: the one that had the focus last, or the first that can be pressed. */
  const settle = () => {
    const all = tools();
    const open = all.filter((tool) => !tool.matches(":disabled"));
    const current = open.find((tool) => tool === at.current) ?? open[0];
    all.forEach((tool) => (tool.tabIndex = tool === current ? 0 : -1));
    // The tool that has the focus was switched off under it: the focus stays in the row. Chromium has taken the focus
    // away by now, while React was not listening, and the others leave it on the tool.
    const now = document.activeElement;
    if (focused.current && at.current?.matches(":disabled") && (now === at.current || now === document.body)) current?.focus({ preventScroll: true });
  };
  useClientLayoutEffect(settle);

  // A `<label>` around the whole editor belongs to the first button in it, which is a tool: a click on its words, or in
  // the text of the rich editor, would press that tool and take the focus there. So such a click ends here.
  useClientLayoutEffect(() => {
    const label = row.current!.closest("label");
    if (!label) return;
    const heard = (event: MouseEvent) => {
      const onSomething = event.target instanceof Element && event.target.closest("a[href], button, input, select, textarea");
      if (!onSomething && row.current!.contains(label.control)) event.preventDefault();
    };
    label.addEventListener("click", heard);
    return () => label.removeEventListener("click", heard);
  }, []);

  return (
    <div
      ref={row}
      role="toolbar"
      aria-label="Formatting"
      // On a phone the buttons stand against each other, and a row that has to break leaves the height of a finger between.
      className={cn("flex flex-wrap items-center gap-0.5 max-sm:gap-x-0 max-sm:gap-y-4", className)}
      // A press on the row's empty room, or on a line between two groups, leaves the focus in the text as a press on a
      // tool does. (A menu opened from here sends its events through here too, from elsewhere on the page.)
      onMouseDown={(event) => {
        if (row.current!.contains(event.target as Node)) keepTheText(event);
      }}
      onFocus={(event) => {
        const tool = toolOf(event.target);
        if (!tool) return; // the focus of a menu that was opened from here
        at.current = tool;
        focused.current = true;
        settle();
      }}
      onBlur={(event) => {
        // A tool that is switched off under the focus is not somebody leaving.
        if (!(event.target as Element).matches(":disabled")) focused.current = false;
      }}
      onKeyDown={(event) => {
        const tool = toolOf(event.target);
        if (!tool || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const open = tools().filter((one) => !one.matches(":disabled"));
        const here = open.indexOf(tool as HTMLButtonElement);
        const forward = getComputedStyle(row.current!).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
        const back = forward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
        const to = event.key === forward ? here + 1 : event.key === back ? here - 1 : event.key === "Home" ? 0 : event.key === "End" ? open.length - 1 : null;
        if (to === null || here < 0) return;
        event.preventDefault();
        open[(to + open.length) % open.length]!.focus();
      }}
    >
      {children}
    </div>
  );
}

/** A thin line between two groups of tools. */
export const ToolLine = () => <div role="separator" aria-orientation="vertical" className="mx-0.5 h-4 w-px shrink-0 bg-border max-sm:mx-px" />;

export interface ToolProps extends React.ComponentProps<typeof Button> {
  /** The name of an icon-only tool. It is also in its tooltip. */
  name: string;
  /** Its key, shown after the name. */
  keys?: string;
}

/** An icon-only tool: a name, and a tooltip with the name and its key. */
export const Tool = React.forwardRef<HTMLButtonElement, ToolProps>(({ name, keys, ...props }, ref) => (
  <Hint label={keys ? `${name} (${keys})` : name}>
    <Button ref={ref} type="button" variant="ghost" size="sm" iconOnly data-editor-tool="" aria-label={name} className={TOUCH} onMouseDown={keepTheText} {...props} />
  </Hint>
));
Tool.displayName = "Tool";

/** Whether this is a Mac, an iPhone or an iPad, where the key is Command and not Control. */
export const onApple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform);

/** A key as this machine writes it: "⌘B" or "Ctrl+B". */
export const keyName = (letter: string) => (onApple() ? `⌘${letter}` : `Ctrl+${letter}`);
