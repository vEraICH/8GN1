"use client";

import * as React from "react";
import { Input, type InputProps } from "../input/input";

/* A field for an amount or a quantity. It is `Input` with `type="number"`, so its heights, border,
   focus ring and phone text are Input's, and the value, the arrow keys and `min`, `max` and `step`
   are the browser's own.
   It draws no step buttons of its own: the browser shows its arrows where there is a pointer, and
   a phone has the keyboard. */

/** The phone keyboard. The digit pads have no minus sign, so they are asked for only when the
    number cannot be below zero; otherwise the browser's own choice for a number stands. */
function keyboard(min: InputProps["min"], step: InputProps["step"]) {
  if (min === undefined || !(Number(min) >= 0)) return undefined;
  const whole = Number.isInteger(Number(min)) && (step === undefined || Number.isInteger(Number(step)));
  return whole ? "numeric" : "decimal";
}

export interface NumberInputProps extends Omit<InputProps, "type" | "size"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(({ size = "md", inputMode, min, step, onWheel, ...props }, ref) => (
  <Input
    ref={ref}
    type="number"
    size={size}
    data-8gn1-input={undefined}
    data-8gn1-number-input=""
    inputMode={inputMode ?? keyboard(min, step)}
    min={min}
    step={step}
    onWheel={(event) => {
      onWheel?.(event);
      // A focused number field counts up and down with the mouse wheel. A person who scrolls the
      // page would change an amount without seeing it, so the field lets go of the focus instead.
      if (event.currentTarget === event.currentTarget.ownerDocument.activeElement) event.currentTarget.blur();
    }}
    {...props}
  />
));
NumberInput.displayName = "NumberInput";
