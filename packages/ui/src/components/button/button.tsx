import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Dense buttons: base 24px / sm 20px / lg 28px, 6px radius,
   13px medium text. Primary text stays white in every theme.
   Press feedback: a subtle active scale. Reduced-motion users are covered by the
   reduced-motion block, which collapses the transition to instant (no animated depress). Tailwind v4
   `scale-*` sets the standalone `scale` property, so the transition lists `scale` (not `transform`)
   — same gotcha as the modal and the toggle. (`motion-safe:` variants compile to nothing
   in this project's Tailwind setup, so gating is done via the reduced-motion media block, not the variant.) */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-[6px] font-medium whitespace-nowrap transition-[background,border-color,filter,scale] duration-100 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:brightness-95",
        secondary: "bg-surface text-foreground border border-border-strong shadow-raised hover:bg-surface-2",
        outline: "border border-border-strong text-foreground hover:bg-surface-2",
        ghost: "text-foreground-2 hover:bg-hover hover:text-foreground",
        destructive: "bg-danger text-white hover:brightness-95",
      },
      size: {
        sm: "h-5 rounded-[4px] px-1.5 text-xs",
        md: "h-6 px-2 text-sm",
        lg: "h-7 px-2.5 text-sm",
        icon: "h-7 w-7 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
Button.displayName = "Button";

export { buttonVariants };
