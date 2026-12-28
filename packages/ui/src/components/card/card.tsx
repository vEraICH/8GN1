import * as React from "react";
import { cn } from "../../lib/cn";

type Div = React.HTMLAttributes<HTMLDivElement>;

/* A card lies on the page, so it has a border and no shadow. Its corner is the middle one, and its
   room is in steps, so it follows the density of its region. */
export const Card = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-card="" className={cn("corner-md border border-border bg-surface", className)} {...props} />
));
Card.displayName = "Card";

export const CardHeader = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-card-header="" className={cn("flex flex-col gap-1 p-3.5", className)} {...props} />
));
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} data-8gn1-card-title="" className={cn("text-title role-strong", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} data-8gn1-card-description="" className={cn("text-small role-subtle", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-card-content="" className={cn("p-3.5 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-card-footer="" className={cn("flex items-center gap-2 p-3.5 pt-0", className)} {...props} />
));
CardFooter.displayName = "CardFooter";
