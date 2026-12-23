import * as React from "react";
import { cn } from "../../lib/cn";

export interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  /** Whether the switch is on. Controlled — there is no internal state. */
  checked: boolean;
  /** Called with the NEXT value. */
  onCheckedChange: (next: boolean) => void;
  /** Accessible name. Pass this, or wire `aria-labelledby` to a visible label. */
  label?: string;
}

/**
 * A binary on/off switch — the first one in the design system.
 *
 * WHY IT IS A `button role="switch"` AND NOT A CHECKBOX. A switch takes effect immediately; a
 * checkbox states an intention that some later Save commits. Every use we have is the former (a
 * project feature, a board lane), so `role="switch"` is what a screen reader should announce —
 * "on/off", not "checked". `Input`'s checkbox variant stays the right control for a form field.
 *
 * NO RADIX PRIMITIVE for this one, deliberately: `@radix-ui/react-switch` is not in the tree, and
 * this control is a button, two spans and `aria-checked`. The dependency would cost more than it
 * saves, and the app already hand-rolled this exact shape once (the Board toggle in the state
 * editor) — which is the actual argument for putting it here, so the next one is not a third copy.
 * The geometry matches that toggle (26×15 track, 11px thumb) so the two never disagree on screen.
 *
 * Motion rides `--duration-move` like every other in-place movement in the DS, so it goes still
 * under `prefers-reduced-motion` with the rest of the product rather than needing its own rule.
 */
export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, label, className, disabled, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-[15px] w-[26px] shrink-0 rounded-full outline-none transition-colors duration-[var(--duration-move)]",
        "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        checked ? "bg-primary" : "bg-border-strong",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "absolute left-[2px] top-[2px] h-[11px] w-[11px] rounded-full bg-white shadow transition-transform duration-[var(--duration-move)]",
          checked ? "translate-x-[11px]" : "translate-x-0",
        )}
      />
    </button>
  ),
);
Switch.displayName = "Switch";
