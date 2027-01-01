import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";
import { variants } from "../../lib/variants";
import { Spinner } from "../spinner/spinner";

/* Everything a Button measures comes from the theme: its height and text from the control height
   (`control-*`), its corners from the corner dial (`corner-sm`), its focus ring from `focus-ring`.
   No number is written here. A Button lies on the page, so it has a border where its variant
   needs one and never a shadow.
   An icon inside is four steps wide, so it grows with density like the button around it.
   A phone gets a touch area of at least 44 pixels (`touch-area`) in every size. `lg` needs it too: it is a quarter
   pixel short of 44 as it is drawn there, and much shorter in an app that sets a tighter step of its own (#652).
   Press feedback: a subtle active scale. Tailwind v4's `scale-*` sets the standalone `scale`
   property, so the transition lists `scale`, not `transform`. Reduced motion is handled by the
   theme's reduced-motion block.
   While `loading`, the button keeps its words in place, unseen, so that its width and its name
   stay, and draws a Spinner over them. It is not `disabled`: that would take the keyboard focus
   away from the person who just pressed it. It says it is off and busy, and takes no press.
   With forced colours (Windows' contrast themes) our fills are gone, so a button that is told by
   one has an edge there, the main one of 2 pixels; `inline` reads as words and has none; and what is
   disabled is in the system's grey, not faded (docs/conventions/forced-colours.md).
   With `pressed`, the button is a switch. Its look hangs on the option and never on `aria-pressed`:
   the chart's legend writes that attribute itself and has a look of its own. A `ghost` has no
   border, so a switch is given one that is unseen, and it is as large off as on. */
const looks = variants(
  "inline-flex items-center justify-center gap-1.5 corner-sm font-medium whitespace-nowrap focus-ring [&_svg]:size-4 [&_svg]:shrink-0 transition-[background,border-color,filter,scale] duration-100 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none disabled:forced-off",
  {
    variant: {
      primary: "bg-primary text-primary-foreground hover:brightness-95 forced-edge-2",
      secondary: "bg-surface text-foreground border border-border-strong hover:bg-surface-2",
      outline: "border border-border-strong text-foreground hover:bg-surface-2",
      ghost: "text-foreground hover:bg-hover forced-edge",
      destructive: "bg-danger text-white hover:brightness-95 forced-edge",
      inline: "text-foreground hover:bg-surface",
    },
    size: {
      xs: "control-xs touch-area px-1.5",
      sm: "control-sm touch-area px-2",
      md: "control-md touch-area px-3",
      lg: "control-lg touch-area px-4",
    },
  },
  { variant: "primary", size: "md" },
);

/* `inline` is a value that reads as the text beside it and opens a picker. It comes after the size,
   whose padding it changes on the left: the frame it shows reaches two steps to the left of the
   words, the border included, so the words stand in line with plain text in the same column. */
const inline =
  "-ml-2 w-[calc(100%+--spacing(2))] min-w-0 justify-start pl-[calc(--spacing(2)-1px)] text-left font-normal max-sm:text-title border border-transparent hover:border-border-strong focus-visible:border-border-strong focus-visible:bg-surface aria-expanded:border-border-strong aria-expanded:bg-surface data-[state=open]:border-border-strong data-[state=open]:bg-surface forced-no-edge";

/** The variants that can show they are pressed. A filled button and a value in text have no such look. */
const PRESSABLE = ["ghost", "secondary", "outline"];

/* Under the pointer it stays as it is. Where the system forces its own colours, it is something chosen, and the theme's
   class says how that looks, also pressed and disabled. A `ghost` has an edge of its own there, which is given the
   fill's colour; disabled, the theme's grey still wins. */
const pressedLook = "border-primary bg-primary/10 text-accent-text hover:bg-primary/10 forced-chosen forced-colors:[--forced-ink:Highlight]";

/** A link goes somewhere and cannot stay pressed. It is known by its tag, or by where a router's link goes. */
const isLink = (child: React.ReactNode) => {
  if (!React.isValidElement<{ href?: unknown; to?: unknown }>(child)) return false;
  return child.type === "a" || child.props.href != null || child.props.to != null;
};

const buttonVariants = (chosen: Parameters<typeof looks>[0] = {}) => cn(looks(chosen), chosen.variant === "inline" && inline);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** How much the button stands out. `inline` is a value that reads as text and opens a picker. */
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive" | "inline";
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
  /** A square button for one icon and no text. Give it an `aria-label`. */
  iconOnly?: boolean;
  /** Put the button's look on the one element inside it, such as a link. */
  asChild?: boolean;
  /** The action is running: a spinner takes the place of the words, the width stays, and presses do nothing. Not with `asChild`. */
  loading?: boolean;
  /** Given, the button is a switch that is on or off: it says so, and on it looks pressed. Only `ghost`, `secondary` and `outline` show it, so name one of them: the default does not. Not on a link. */
  pressed?: boolean;
}

/** The keys that press a button, or open what it opens. */
const PRESS_KEYS = ["Enter", " ", "ArrowDown", "ArrowUp"];

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", iconOnly = false, asChild = false, loading = false, pressed, children, ...props }, ref) => {
    // A link goes somewhere; it has no action to wait for.
    const busy = loading && !asChild;
    const held: React.ButtonHTMLAttributes<HTMLButtonElement> = busy
      ? {
          "aria-busy": true,
          "aria-disabled": true,
          // Stops a form being sent, and a row or a card around the button hearing the press.
          onClick: (event) => {
            event.preventDefault();
            event.stopPropagation();
          },
          onPointerDown: undefined,
          onMouseDown: undefined,
          onKeyDown: (event) => {
            if (!PRESS_KEYS.includes(event.key)) props.onKeyDown?.(event);
          },
        }
      : {};
    const toggle = pressed !== undefined && !(asChild && isLink(children));
    const shows = toggle && PRESSABLE.includes(variant);
    const Comp = (asChild ? Slot : "button") as "button";
    return (
      <Comp
        ref={ref}
        data-8gn1-button={`variant=${variant}`}
        // A value in a form must open its picker, not send the form.
        type={variant === "inline" && !asChild ? "button" : undefined}
        className={cn(buttonVariants({ variant, size }), shows && variant === "ghost" && "border border-transparent", shows && pressed && pressedLook, iconOnly && "aspect-square px-0", busy && "relative cursor-default active:scale-100", className)}
        {...props}
        // After the client's own, so that what is said and what is seen agree.
        {...(toggle && { "aria-pressed": pressed })}
        {...held}
      >
        {busy ? (
          <>
            <span className="inline-flex items-center gap-1.5 opacity-0">{children}</span>
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <Spinner />
            </span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
