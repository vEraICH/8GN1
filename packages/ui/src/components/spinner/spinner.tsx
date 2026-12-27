import * as React from "react";
import { cn } from "../../lib/cn";

/* A ring with a quarter of it drawn strong, turning. It takes the colour of the words around it,
   and is sized in steps, so it grows with density like an icon. For a person who asks their system
   for reduced motion it stands still. */

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  /** Its name for a screen reader: what is being waited for. */
  label?: string;
}

export const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(({ className, label = "Loading", ...props }, ref) => (
  <svg
    ref={ref}
    role="status"
    aria-label={label}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={3}
    data-8gn1-spinner=""
    className={cn("size-4 shrink-0 animate-spin motion-reduce:animate-none", className)}
    {...props}
  >
    <circle cx="12" cy="12" r="9" className="opacity-25" />
    <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
  </svg>
));
Spinner.displayName = "Spinner";
