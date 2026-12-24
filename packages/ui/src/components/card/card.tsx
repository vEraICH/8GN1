import * as React from "react";
import { cn } from "../../lib/cn";

type Div = React.HTMLAttributes<HTMLDivElement>;

/* Dense cards: 8px radius, hairline border, whisper shadow,
   14px padding. Titles are Inter 13px semibold — the display face is reserved
   for the wordmark and quick-create title. */
export const Card = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("rounded-[8px] border border-border bg-surface shadow-raised", className)} {...props} />
));
Card.displayName = "Card";

export const CardHeader = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col gap-1 p-3.5", className)} {...props} />
));
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-sm font-semibold text-foreground", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("text-sm text-muted", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-3.5 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center gap-2 p-3.5 pt-0", className)} {...props} />
));
CardFooter.displayName = "CardFooter";
