"use client";

import * as React from "react";
import { cn } from "../../lib/cn";

/* It stands on the browser's own radio buttons, as `Checkbox` does. So the keyboard comes from the
   browser: Tab reaches the chosen one, the arrow keys move and choose, Space chooses. A screen
   reader hears the group by its label, each option by its label, and its hint after it.
   The group is a `<fieldset>`, so `disabled` on it switches every option off.
   The circle is sized in steps, so it grows with density, and accent-color rides the brand. On a
   phone each row is at least ten steps tall and its touch area at least 44 pixels: the whole row
   is the label, so a press anywhere on it chooses. */

interface RadioGroupContextValue {
  name: string;
  /** `undefined`: the group keeps no state. `null`: the caller keeps it and nothing is chosen. */
  value: string | null | undefined;
  defaultValue: string | undefined;
  choose: (value: string) => void;
  invalid: boolean;
}
const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, "defaultValue" | "onChange"> {
  /** What is being chosen. It is shown above the options and names the group. */
  label: string;
  /** The chosen option, when you keep the state yourself; `null` while nothing is chosen. Use it with `onValueChange`. */
  value?: string | null;
  /** The option chosen at first, when the group keeps the state. */
  defaultValue?: string;
  /** Called with an option's value when a person chooses it. */
  onValueChange?: (value: string) => void;
  /** The name a form sends the value under. Left out, the group makes one of its own. */
  name?: string;
  /** What is wrong with the choice. It is shown under the options in the danger colour. */
  error?: string;
}

export const RadioGroup = React.forwardRef<HTMLFieldSetElement, RadioGroupProps>(
  ({ className, label, value, defaultValue, onValueChange, name, error, children, "aria-describedby": describedBy, ...props }, ref) => {
    const id = React.useId();
    const errorId = error ? `${id}-error` : undefined;
    const context = React.useMemo(
      () => ({ name: name ?? id, value, defaultValue, choose: (next: string) => onValueChange?.(next), invalid: Boolean(error) }),
      [name, id, value, defaultValue, onValueChange, error],
    );
    return (
      <RadioGroupContext.Provider value={context}>
        <fieldset
          ref={ref}
          role="radiogroup"
          aria-invalid={error ? true : undefined}
          aria-describedby={[describedBy, errorId].filter(Boolean).join(" ") || undefined}
          data-8gn1-radio-group=""
          className={cn("min-w-0", className)}
          {...props}
        >
          <legend className="mb-1.5 text-small role-default">{label}</legend>
          <div className="flex flex-col gap-2">{children}</div>
          {error ? (
            <p id={errorId} className="mt-1.5 text-small text-danger-text">
              {error}
            </p>
          ) : null}
        </fieldset>
      </RadioGroupContext.Provider>
    );
  },
);
RadioGroup.displayName = "RadioGroup";

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "name" | "checked" | "defaultChecked"> {
  /** What the group's value becomes when this one is chosen. */
  value: string;
  /** The words beside the circle. */
  label: React.ReactNode;
  /** A line of help under the label. */
  hint?: React.ReactNode;
}

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(({ className, value, label, hint, onChange, ...props }, ref) => {
  const group = React.useContext(RadioGroupContext);
  if (!group) throw new Error("<Radio> must be inside <RadioGroup>.");
  const id = React.useId();
  const state = group.value === undefined ? { defaultChecked: group.defaultValue === value } : { checked: group.value === value };
  return (
    <label className="flex items-center touch-area max-sm:min-h-10 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
      <span className="flex items-start gap-2 text-small">
        {/* As tall as one line of the label, so the circle sits in the middle of the first line. */}
        <span className="flex h-lh shrink-0 items-center">
          <input
            ref={ref}
            type="radio"
            name={group.name}
            value={value}
            {...state}
            onChange={(event) => {
              onChange?.(event);
              if (!event.defaultPrevented) group.choose(value);
            }}
            aria-labelledby={`${id}-label`}
            aria-describedby={hint ? `${id}-hint` : undefined}
            data-8gn1-radio=""
            className={cn("size-3.5 accent-primary focus-ring", className)}
            {...props}
          />
        </span>
        <span className="flex flex-col">
          <span id={`${id}-label`} className="role-default">
            {label}
          </span>
          {hint ? (
            <span id={`${id}-hint`} className="role-subtle">
              {hint}
            </span>
          ) : null}
        </span>
      </span>
    </label>
  );
});
Radio.displayName = "Radio";
