import { Field } from "../input/input";
import { NumberInput } from "./number-input";

/** A quantity and an amount of money, each in a `Field`. The unit is in the label. */
export const basic = () => (
  <div className="flex max-w-xs flex-col gap-3">
    <Field htmlFor="seats" label="Seats">
      <NumberInput id="seats" min={1} defaultValue={5} />
    </Field>
    <Field htmlFor="budget" label="Budget (THB)" hint="Leave empty if there is none.">
      <NumberInput id="budget" min={0} step="0.01" defaultValue="12500.50" />
    </Field>
  </div>
);

/** The four heights, the same as `Input`'s. */
export const sizes = () => (
  <div className="flex max-w-xs flex-col gap-3">
    {(["xs", "sm", "md", "lg"] as const).map((size) => (
      <NumberInput key={size} size={size} aria-label={`Quantity, ${size}`} defaultValue={12} />
    ))}
  </div>
);

/** Empty with a placeholder, disabled, and invalid with its message. */
export const states = () => (
  <div className="flex max-w-xs flex-col gap-3">
    <NumberInput aria-label="Empty" min={0} placeholder="0" />
    <NumberInput aria-label="Disabled" defaultValue={3} disabled />
    <Field htmlFor="over" label="Hours" error="Enter 24 hours or fewer.">
      <NumberInput id="over" min={0} max={24} defaultValue={30} aria-invalid="true" />
    </Field>
  </div>
);

/** Disabled, beside one that can be used. */
export const disabled = () => (
  <div className="flex max-w-xs flex-col gap-3">
    <NumberInput aria-label="Seats" defaultValue={5} />
    <NumberInput aria-label="Seats, disabled" defaultValue={5} disabled />
  </div>
);
