"use client";

import * as React from "react";
import { Button, Hint, cn } from "@8gn1/ui";
import { useClientLayoutEffect } from "../use-client-layout-effect";

/* The row of tools inside the editor's frame: one stop for the Tab key, and the arrow keys move inside it. */

const TOOL = "[data-editor-tool]";

/** A press with a mouse or a finger leaves the focus, and with it the selection and the keyboard on the screen, in the text. */
export const keepTheText = (event: React.MouseEvent) => event.preventDefault();

export function ToolRow({ className, children }: { className?: string; children: React.ReactNode }) {
  const row = React.useRef<HTMLDivElement | null>(null);
  const at = React.useRef<Element | null>(null);
  const tools = () => [...row.current!.querySelectorAll<HTMLButtonElement>(TOOL)];
  const toolOf = (target: EventTarget | null) => (target instanceof Element && row.current?.contains(target) ? target.closest(TOOL) : null);

  /** One tool is reached by Tab: the one that had the focus last, or the first that can be pressed. */
  const settle = () => {
    const all = tools();
    const open = all.filter((tool) => !tool.matches(":disabled"));
    const current = open.find((tool) => tool === at.current) ?? open[0];
    all.forEach((tool) => (tool.tabIndex = tool === current ? 0 : -1));
  };
  useClientLayoutEffect(settle);

  // A `<label>` around the whole editor presses the first button in it for every click on its words, and on the text of
  // the rich editor too. Such a press comes while the click that caused it is still being told around, so a tool that
  // hears of a press then does not take it.
  useClientLayoutEffect(() => {
    const label = row.current!.closest("label");
    if (!label) return;
    let elsewhere = false;
    const heard = (event: MouseEvent) => {
      if (!toolOf(event.target)) {
        elsewhere = true;
        setTimeout(() => (elsewhere = false));
      } else if (elsewhere) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    label.addEventListener("click", heard, true);
    return () => label.removeEventListener("click", heard, true);
  }, []);

  return (
    <div
      ref={row}
      role="toolbar"
      aria-label="Formatting"
      className={cn("flex flex-wrap items-center gap-0.5", className)}
      onFocus={(event) => {
        const tool = toolOf(event.target);
        if (!tool) return; // the focus of a menu that was opened from here
        at.current = tool;
        settle();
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
export const ToolLine = () => <div role="separator" aria-orientation="vertical" className="mx-0.5 h-4 w-px shrink-0 bg-border" />;

export interface ToolProps extends React.ComponentProps<typeof Button> {
  /** The name of an icon-only tool. It is also in its tooltip. */
  name: string;
  /** Its key, shown after the name. */
  keys?: string;
}

/** An icon-only tool: a name, and a tooltip with the name and its key. */
export const Tool = React.forwardRef<HTMLButtonElement, ToolProps>(({ name, keys, ...props }, ref) => (
  <Hint label={keys ? `${name} (${keys})` : name}>
    <Button ref={ref} type="button" variant="ghost" size="sm" iconOnly data-editor-tool="" aria-label={name} onMouseDown={keepTheText} {...props} />
  </Hint>
));
Tool.displayName = "Tool";

/** Whether this is a Mac, an iPhone or an iPad, where the key is Command and not Control. */
export const onApple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform);

/** A key as this machine writes it: "⌘B" or "Ctrl+B". */
export const keyName = (letter: string) => (onApple() ? `⌘${letter}` : `Ctrl+${letter}`);
