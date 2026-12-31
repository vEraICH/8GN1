"use client";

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
 * NO PACKAGE under this one, deliberately: this control is a button, two spans and `aria-checked`.
 * A dependency would cost more than it saves, and the app already hand-rolled this exact shape once (the Board toggle in the state
 * editor) — which is the actual argument for putting it here, so the next one is not a third copy.
 * Track and thumb are sized in spacing steps, so the switch grows with density like the controls
 * around it: a track 7 steps by 4, a thumb of 3, half a step in from the edge. The thumb lies on
 * the track, so it has no shadow. On a phone the switch gets a touch area of at least 44 pixels.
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
      data-8gn1-switch=""
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-4 w-7 shrink-0 rounded-full focus-ring touch-area transition-colors duration-[var(--duration-move)]",
        // Forced colours take both fills away. A line then draws the track and the thumb, and where the thumb stands says
        // on or off. The focus ring is the same line, so there it stands clear of the track.
        "forced-colors:outline forced-colors:focus-visible:outline-offset-2",
        checked ? "bg-primary" : "bg-control-off",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "absolute left-0.5 top-0.5 size-3 rounded-full bg-white transition-transform duration-[var(--duration-move)] forced-colors:outline",
          checked ? "translate-x-3" : "translate-x-0",
        )}
      />
    </button>
  ),
);
Switch.displayName = "Switch";
