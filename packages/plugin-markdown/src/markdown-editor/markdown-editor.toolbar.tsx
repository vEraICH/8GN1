"use client";

import * as React from "react";
import { Button, Hint, cn } from "@8gn1/ui";
import { useClientLayoutEffect } from "../use-client-layout-effect";

/* The row of tools inside the editor's frame: one stop for the Tab key, and the arrow keys move inside it. */

const TOOL = "[data-editor-tool]";
/** A small button has an area of 44 pixels to press on a phone. In a row it would lie over its neighbours, so it is as
 *  wide as the button, and as high as it was. */
export const TOUCH = "max-sm:after:w-full!";

/** Out of sight, here or in a group around it. */
const isAway = (tool: Element, row: Element) => {
  const hidden = tool.closest("[hidden]");
  return !!hidden && row.contains(hidden);
};

/** A press with a mouse or a finger leaves the focus, and with it the selection and the keyboard on the screen, in the text. */
export const keepTheText = (event: React.MouseEvent) => event.preventDefault();

/**
 * Hides what does not fit, and says how many groups moved. A group says with `data-moves` when its turn comes, and then
 * the button "More" (`data-more`) is there in their place. Nothing is rendered anew for this, so it is done before the
 * screen is drawn. Returns the number of groups that moved. Only when the row does not fit with all of them moved, as
 * under 250 pixels in Markdown mode, does it take a second line: else "Preview" or "MD" could not be reached.
 */
function fit(row: HTMLElement) {
  const sizer = row.previousElementSibling as HTMLElement;
  const end = row.querySelector<HTMLElement>("[data-tools-end]")!;
  const more = row.querySelector<HTMLElement>("[data-more]")!;
  const groups = [...row.querySelectorAll<HTMLElement>("[data-moves]")];
  const style = getComputedStyle(row);
  const space = { left: parseFloat(style.paddingLeft) || 0, right: parseFloat(style.paddingRight) || 0 };
  const rtl = style.direction === "rtl";
  // By the layout's own numbers, which no movement of a dialog around the editor changes.
  const over = () => (rtl ? end.offsetLeft < space.left - 1 : end.offsetLeft + end.offsetWidth > row.clientWidth - space.right + 1);
  const move = (count: number) => {
    groups.forEach((group) => (group.hidden = Number(group.dataset.moves) <= count));
    more.hidden = count === 0;
  };
  const focus = document.activeElement as HTMLElement | null;
  const were = groups.filter((group) => group.hidden); // behind "More" until now
  sizer.style.width = "";
  row.removeAttribute("data-wrapped");
  move(0);
  let count = 0;
  if (row.clientWidth > 0 && over()) {
    // The row is asked to be as wide as all its tools, so that a box that takes its width from the row does not get
    // narrower because some of them moved, and then keep them away for good.
    sizer.style.width = `${rtl ? row.clientWidth - end.offsetLeft + space.right : end.offsetLeft + end.offsetWidth + space.right}px`;
    do move(++count);
    while (count < groups.length && over());
    if (over()) row.setAttribute("data-wrapped", "");
  }
  if (row.clientWidth > 0) row.setAttribute("data-fitted", "");
  // The tool with the focus has moved, or "More" has gone: the focus goes to where the tool is now.
  if (focus && row.contains(focus) && isAway(focus, row)) {
    const next = (more.hidden ? were[0] : more)?.querySelector<HTMLElement>("[data-editor-tool]");
    next?.focus({ preventScroll: true });
  }
  return count;
}

/** Lays the mark that the link panel opens at over the tool "Link", or over "More" while "Link" is in there. */
function markLink(row: HTMLElement) {
  const mark = row.parentElement!.querySelector<HTMLElement>("[data-link-mark]");
  const link = row.querySelector<HTMLElement>("[data-link]");
  const from = link && !isAway(link, row) ? link : row.querySelector<HTMLElement>("[data-more] [data-editor-tool]");
  if (!mark || !from) return;
  mark.style.left = `${row.offsetLeft + from.offsetLeft}px`;
  mark.style.top = `${row.offsetTop + from.offsetTop}px`;
  mark.style.width = `${from.offsetWidth}px`;
  mark.style.height = `${from.offsetHeight}px`;
}

export interface ToolRowProps {
  /** What the tools of the row depend on. A change is measured again. */
  of: string;
  /** How many groups are behind "More". */
  onMoved: (count: number) => void;
  /** The element with `data-link-mark`, which is laid over the tool the link panel opens at. */
  mark?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function ToolRow({ of, onMoved, mark, className, children }: ToolRowProps) {
  const row = React.useRef<HTMLDivElement | null>(null);
  const at = React.useRef<HTMLElement | null>(null);
  const focused = React.useRef(false); // the focus is on a tool
  const tools = () => [...row.current!.querySelectorAll<HTMLButtonElement>(TOOL)];
  const canTake = (tool: HTMLButtonElement) => !tool.matches(":disabled") && !isAway(tool, row.current!);
  const toolOf = (target: EventTarget | null) => (target instanceof Element && row.current?.contains(target) ? target.closest<HTMLElement>(TOOL) : null);

  /** One tool is reached by Tab: the one that had the focus last, or the first that can be pressed. */
  const settle = () => {
    const all = tools();
    const open = all.filter(canTake);
    const current = open.find((tool) => tool === at.current) ?? open[0];
    all.forEach((tool) => (tool.tabIndex = tool === current ? 0 : -1));
    // The tool that has the focus was switched off under it: the focus stays in the row. Chromium has taken the focus
    // away by now, while React was not listening, and the others leave it on the tool.
    const now = document.activeElement;
    if (focused.current && at.current?.matches(":disabled") && (now === at.current || now === document.body)) current?.focus({ preventScroll: true });
  };
  const told = React.useRef(onMoved);
  const measure = () => {
    told.current(fit(row.current!));
    markLink(row.current!);
  };
  const latest = React.useRef(() => {});
  useClientLayoutEffect(() => {
    told.current = onMoved;
    latest.current = () => {
      measure();
      settle();
    };
  });
  useClientLayoutEffect(measure, [of]);
  useClientLayoutEffect(settle);
  // The box gets wider or narrower, or a word in the row does, as when its letters arrive. The box is watched by a line of
  // its own above the row, which is as wide and which nothing here changes: the row grows taller when it takes a second
  // line, the line that asks for width gets another width, and a browser tells the page of an error when what is watched
  // changes as it is answered.
  React.useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => latest.current());
    const el = row.current!;
    [el.parentElement!.firstElementChild!, el.querySelector("[data-tools-end]")!, el.querySelector("[data-insert]")!].forEach((part) => watch.observe(part));
    return () => watch.disconnect();
  }, []);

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
    // The first child is only watched. The second only asks for width (see `fit`), and gives way in a narrow box.
    <div className="relative grid grid-cols-[minmax(0,1fr)]">
    <div aria-hidden="true" className="h-0" />
    <div aria-hidden="true" className="h-0 max-w-full" />
    <div
      ref={row}
      role="toolbar"
      aria-label="Formatting"
      // One line. Until it is measured, what does not fit is not shown. On a phone the buttons stand against each other,
      // and a row that has to break leaves the height of a finger between.
      className={cn("relative flex min-w-0 items-center gap-0.5 max-sm:gap-x-0 [&:not([data-fitted])]:overflow-hidden data-[wrapped]:flex-wrap max-sm:data-[wrapped]:gap-y-4 [&_[data-editor-tool]]:shrink-0", className)}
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
        const open = tools().filter(canTake);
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
      {mark}
    </div>
  );
}

/** Tools that stand together, and move together when the row does not fit. */
export const ToolGroup = ({ moves, children }: { moves: number; children: React.ReactNode }) => (
  <div data-moves={moves} className="flex items-center gap-0.5 max-sm:gap-x-0">
    {children}
  </div>
);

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
