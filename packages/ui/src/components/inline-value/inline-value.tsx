import * as React from "react";
import { cn } from "../../lib/cn";

/** A value that reads as text until it is pointed at. Phone sizes are exact pixels on purpose: the root font is 15px, and text
 *  under 16px makes an iPhone zoom in. */
export const INLINE_VALUE =
  "relative flex h-7 w-full min-w-0 items-center gap-1.5 rounded-[6px] border border-transparent bg-transparent px-2 text-left text-sm text-foreground " +
  "hover:border-border-strong hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-border-strong data-[state=open]:bg-surface " +
  "max-sm:h-[44px] max-sm:text-[16px]";

/** A value that reads as text and opens its picker when pressed. Name it with `aria-label`, including the value. */
export const InlineValue = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(({ className, ...props }, ref) => (
  <button ref={ref} type="button" className={cn(INLINE_VALUE, className)} {...props} />
));
InlineValue.displayName = "InlineValue";
