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
    <h3 ref={ref} data-8gn1-card-title="" className={cn("wrap-break-word text-title role-strong", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} data-8gn1-card-description="" className={cn("wrap-break-word text-small role-subtle", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-card-content="" className={cn("p-3.5 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

/* The footer's buttons go onto a second row when they do not fit in one, as a dialog's do (the same classes, kept equal
   by a test): in the order they are written in, never turned round. A button keeps its own width, and its words one line:
   only one that is wider than the footer by itself breaks them, and grows in height.
   `:where` counts for nothing, so that a class on the client's own button wins. The two without it must win over the button. */
const FOOTER_BUTTON = cn(
  "[:where(&>[data-8gn1-button])]:max-w-full [:where(&>[data-8gn1-button])]:text-center [&>[data-8gn1-button]]:whitespace-normal [:where(&>[data-8gn1-button])]:wrap-anywhere",
  // The height of each size becomes the least height. The height is `fit-content` and not `auto`: a flex row stretches `auto`.
  "[&>.control-xs]:h-fit [:where(&>.control-xs)]:min-h-5 [&>.control-sm]:h-fit [:where(&>.control-sm)]:min-h-6 [&>.control-md]:h-fit [:where(&>.control-md)]:min-h-8 [&>.control-lg]:h-fit [:where(&>.control-lg)]:min-h-10",
  // A little room above and below words on two lines, where one line still fits the height of the size with a border.
  "[:where(&>.control-xs)]:leading-tight [:where(&>.control-sm)]:leading-tight [&>.control-sm]:py-px [&>.control-md]:py-px [&>.control-lg]:py-px",
);

/* A line above the buttons, from edge to edge, as in a dialog, with the same room above and below them. The footer is
   drawn one pixel up, so that where the content ends in a line of its own, such as the frame of a table that touches
   the edges, there is one line and not two. A footer that is the card's first part has the card's border above it. */
export const CardFooter = React.forwardRef<HTMLDivElement, Div>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-card-footer="" className={cn("-mt-px flex flex-wrap items-center gap-2 border-t border-border p-3.5 [[data-8gn1-card]>&:first-child]:border-t-0", FOOTER_BUTTON, className)} {...props} />
));
CardFooter.displayName = "CardFooter";
