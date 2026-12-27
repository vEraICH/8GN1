import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";
import { variants } from "../../lib/variants";

/* Everything a Button measures comes from the theme: its height and text from the control height
   (`control-*`), its corners from the corner dial (`corner-sm`), its focus ring from `focus-ring`.
   No number is written here. A Button lies on the page, so it has a border where its variant
   needs one and never a shadow.
   An icon inside is four steps wide, so it grows with density like the button around it.
   Below `lg`, a phone gets a touch area of at least 44 pixels (`touch-area`); `lg` is that tall
   by itself in comfortable, which is what a phone always gets.
   Press feedback: a subtle active scale. Tailwind v4's `scale-*` sets the standalone `scale`
   property, so the transition lists `scale`, not `transform`. Reduced motion is handled by the
   theme's reduced-motion block. */
const buttonVariants = variants(
  "inline-flex items-center justify-center gap-1.5 corner-sm font-medium whitespace-nowrap focus-ring [&_svg]:size-4 [&_svg]:shrink-0 transition-[background,border-color,filter,scale] duration-100 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
  {
    variant: {
      primary: "bg-primary text-primary-foreground hover:brightness-95",
      secondary: "bg-surface text-foreground border border-border-strong hover:bg-surface-2",
      outline: "border border-border-strong text-foreground hover:bg-surface-2",
      ghost: "text-foreground hover:bg-hover",
      destructive: "bg-danger text-white hover:brightness-95",
    },
    size: {
      xs: "control-xs touch-area px-1.5",
      sm: "control-sm touch-area px-2",
      md: "control-md touch-area px-3",
      lg: "control-lg px-4",
    },
  },
  { variant: "primary", size: "md" },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** How much the button stands out. */
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
  /** A square button for one icon and no text. Give it an `aria-label`. */
  iconOnly?: boolean;
  /** Put the button's look on the one element inside it, such as a link. */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", iconOnly = false, asChild = false, ...props }, ref) => {
    const Comp = (asChild ? Slot : "button") as "button";
    return (
      <Comp
        ref={ref}
        data-8gn1-button={`variant=${variant}`}
        className={cn(buttonVariants({ variant, size }), iconOnly && "aspect-square px-0", className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
