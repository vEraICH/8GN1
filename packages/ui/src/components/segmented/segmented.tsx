import * as React from "react";
import { cn } from "../../lib/cn";

/** A row of joined buttons where exactly one is on (a scope picker, an Hours | Items switch). A button that opens a menu is a `SegmentedButton` as the menu's trigger. */
export const SegmentedControl = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} role="group" className={cn("inline-flex items-stretch overflow-hidden rounded-[6px] border border-border bg-surface", className)} {...props} />
));
SegmentedControl.displayName = "SegmentedControl";

export interface SegmentedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const SegmentedButton = React.forwardRef<HTMLButtonElement, SegmentedButtonProps>(({ className, active, type = "button", ...props }, ref) => (
  <button
    ref={ref}
    type={type}
    aria-pressed={active}
    data-active={active ? "true" : "false"}
    className={cn(
      "inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap border-l border-border px-3 text-sm first:border-l-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60",
      active ? "bg-surface-2 font-medium text-foreground" : "text-foreground-2 hover:bg-hover",
      className,
    )}
    {...props}
  />
));
SegmentedButton.displayName = "SegmentedButton";
