"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { variants } from "../../lib/variants";

/* The control takes its height and text from the control height (`control-*`) and its corners from
   the corner dial (`corner-sm`). The buttons inside fill that height. No number is written here.
   The frame does not clip what is inside it: below `lg`, a phone gets a touch area of at least 44
   pixels (`touch-area`) around each button, and clipping would cut it off. So the end buttons take
   the frame's corners themselves.
   A button's focus ring sits inside the segment (`focus-ring-inside`), so that it does not cover
   its neighbours.
   A disabled button is faded. Forced colours say it by the system's colour for it instead (`forced-off`). */
const controlVariants = variants(
  "inline-flex items-stretch corner-sm border border-border bg-surface",
  { size: { xs: "control-xs", sm: "control-sm", md: "control-md", lg: "control-lg" } },
  { size: "md" },
);

const buttonVariants = variants(
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap border-l border-border font-medium first:border-l-0 first:rounded-l-[inherit] last:rounded-r-[inherit] focus-ring-inside disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60 disabled:forced-off [&_svg]:size-4 [&_svg]:shrink-0",
  { size: { xs: "touch-area px-1.5", sm: "touch-area px-2", md: "touch-area px-3", lg: "px-4" } },
  { size: "md" },
);

export interface SegmentedControlProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

const SizeContext = React.createContext<NonNullable<SegmentedControlProps["size"]>>("md");

/** A row of joined buttons where exactly one is on (a scope picker, an Hours | Items switch). A button that opens a menu is a `SegmentedButton` as the menu's trigger. */
export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(({ className, size = "md", ...props }, ref) => (
  <SizeContext.Provider value={size}>
    <div ref={ref} role="group" data-8gn1-segmented-control="" className={cn(controlVariants({ size }), className)} {...props} />
  </SizeContext.Provider>
));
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
      className={cn(buttonVariants({ size }), active ? "bg-surface-2 text-foreground forced-chosen" : "text-muted hover:bg-hover", className)}
      {...props}
    />
  );
});
SegmentedButton.displayName = "SegmentedButton";
