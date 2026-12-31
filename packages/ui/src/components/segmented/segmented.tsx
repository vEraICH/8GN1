"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { useSizes } from "../tabs/use-sizes";
import { variants } from "../../lib/variants";

/* The control takes its height and text from the control height (`control-*`) and its corners from
   the corner dial (`corner-sm`). The buttons inside fill that height. No number is written here.
   The frame does not clip what is inside it: below `lg`, a phone gets a touch area of at least 44
   pixels (`touch-area`) around each button, and clipping would cut it off. So the end buttons take
   the frame's corners themselves.
   Choices that do not fit in one row take a second one, by `flex-wrap`: none is cut. The height is then the least
   height, and each row is as high as one. In a flexible row the control stays whole while it fits the row by itself
   (`min-w-fit`), so that words beside it wrap first, as they did when the control could not take two rows. Which
   choice lies on which edge of the frame no class can tell, so a script marks it (`data-at`): for the corners, and for
   the lines between the rows.
   A button's focus ring sits inside the segment (`focus-ring-inside`), so that it does not cover
   its neighbours.
   A disabled button is faded. Forced colours say it by the system's colour for it instead (`forced-off`). */
const controlVariants = variants(
  "inline-flex min-w-fit flex-wrap items-stretch corner-sm border border-border bg-surface",
  {
    size: {
      xs: "control-xs [&.control-xs]:h-fit [:where(&.control-xs)]:min-h-5",
      sm: "control-sm [&.control-sm]:h-fit [:where(&.control-sm)]:min-h-6",
      md: "control-md [&.control-md]:h-fit [:where(&.control-md)]:min-h-8",
      lg: "control-lg [&.control-lg]:h-fit [:where(&.control-lg)]:min-h-10",
    },
  },
  { size: "md" },
);

/* A choice in a control of two rows or more. It fills its row, its words may break when it is wider than the control, and
   it takes a corner of the frame only where it lies in one. The line at its left is the frame's own, at the left edge. */
const onRows =
  "[[data-wraps]>&]:min-w-0 [[data-wraps]>&]:shrink [[data-wraps]>&]:grow [[data-wraps]>&]:justify-center [[data-wraps]>&]:text-center " +
  "[[data-wraps]>&]:whitespace-normal [[data-wraps]>&]:wrap-break-word [[data-wraps]>&]:border-l [[data-wraps]>&]:rounded-none " +
  "[[data-wraps]>&:not([data-at~=top])]:border-t " +
  "[[data-wraps]>&[data-at~=left]]:border-l-transparent forced-colors:[[data-wraps]>&[data-at~=left]]:border-l-[Canvas] " +
  "[[data-wraps]>&[data-at~=top][data-at~=left]]:rounded-tl-[inherit] [[data-wraps]>&[data-at~=top][data-at~=right]]:rounded-tr-[inherit] " +
  "[[data-wraps]>&[data-at~=bottom][data-at~=left]]:rounded-bl-[inherit] [[data-wraps]>&[data-at~=bottom][data-at~=right]]:rounded-br-[inherit]";

const buttonVariants = variants(
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap border-l border-border font-medium first:border-l-0 first:rounded-l-[inherit] last:rounded-r-[inherit] focus-ring-inside disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60 disabled:forced-off [&_svg]:size-4 [&_svg]:shrink-0",
  {
    size: {
      // A row is as high as the control, less its frame. In one row no choice asks for more than that, also where the
      // line of words is the taller of the two, as in the smallest control at compact density. In no row less: the rows
      // are then as high before the script has marked them, and marking them does not move the page.
      xs: "touch-area px-1.5 [.control-xs:not([data-wraps])>&]:max-h-[calc(var(--spacing)*5-2px)] [.control-xs>&]:min-h-[calc(var(--spacing)*5-2px)]",
      sm: "touch-area px-2 [.control-sm:not([data-wraps])>&]:max-h-[calc(var(--spacing)*6-2px)] [.control-sm>&]:min-h-[calc(var(--spacing)*6-2px)]",
      md: "touch-area px-3 [.control-md:not([data-wraps])>&]:max-h-[calc(var(--spacing)*8-2px)] [.control-md>&]:min-h-[calc(var(--spacing)*8-2px)]",
      lg: "px-4 [.control-lg:not([data-wraps])>&]:max-h-[calc(var(--spacing)*10-2px)] [.control-lg>&]:min-h-[calc(var(--spacing)*10-2px)]",
    },
  },
  { size: "md" },
);

export interface SegmentedControlProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

const SizeContext = React.createContext<NonNullable<SegmentedControlProps["size"]>>("md");

/** Which edges of the control each choice lies on, once the choices take two rows or more. */
function markEdges(control: HTMLElement) {
  const choices = (Array.from(control.children) as HTMLElement[]).filter((c) => c.matches("[data-8gn1-segmented-button]") && c.offsetWidth);
  const tops = choices.map((c) => c.offsetTop);
  const [first, last] = [Math.min(...tops), Math.max(...tops)];
  control.toggleAttribute("data-wraps", first < last);
  for (const choice of choices) {
    const row = choices.filter((other) => other.offsetTop === choice.offsetTop).map((other) => other.offsetLeft);
    const at = [choice.offsetTop === first && "top", choice.offsetTop === last && "bottom", choice.offsetLeft === Math.min(...row) && "left", choice.offsetLeft === Math.max(...row) && "right"];
    if (first < last) choice.setAttribute("data-at", at.filter(Boolean).join(" "));
    else choice.removeAttribute("data-at");
  }
}

/** A row of joined buttons where exactly one is on (a scope picker, an Hours | Items switch). A button that opens a menu is a `SegmentedButton` as the menu's trigger. */
export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(({ className, size = "md", ...props }, ref) => {
  const own = React.useRef<HTMLDivElement | null>(null);
  useSizes(
    own,
    React.useCallback(() => markEdges(own.current!), []),
  );
  return (
    <SizeContext.Provider value={size}>
      <div
        ref={(node) => {
          own.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        role="group"
        data-8gn1-segmented-control=""
        className={cn(controlVariants({ size }), className)}
        {...props}
      />
    </SizeContext.Provider>
  );
});
SegmentedControl.displayName = "SegmentedControl";

export interface SegmentedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const SegmentedButton = React.forwardRef<HTMLButtonElement, SegmentedButtonProps>(({ className, active, type = "button", ...props }, ref) => {
  const size = React.useContext(SizeContext);
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={active}
      data-active={active ? "true" : "false"}
      data-8gn1-segmented-button=""
      className={cn(buttonVariants({ size }), onRows, active ? "bg-surface-2 text-foreground forced-chosen" : "text-muted hover:bg-hover", className)}
      {...props}
    />
  );
});
SegmentedButton.displayName = "SegmentedButton";
