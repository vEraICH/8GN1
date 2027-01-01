# NumberInput

## Purpose

Lets a person type an amount or a quantity.

## Use when

- The value is a number that could be counted or added up: seats, hours, a price, a budget.
- It has a smallest or largest value, or moves in steps.

## Do not use when

- The digits are a name and not an amount: a phone number, a postcode, a card or account number, a code. Use `Input` with `inputMode="numeric"`: a number field drops leading zeros and takes no spaces.
- The person picks one of a few fixed amounts. Use `Select` or `SegmentedControl`.
- The value is a date or a time. Use `Input` with `type="date"` or `type="time"`.
- The number is only shown. Write it as text.

## Options

<!-- options:start -->

### NumberInput

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |

<!-- options:end -->

It accepts every attribute of `<input>` except `type`: `value`, `defaultValue`, `onChange`, `min`, `max`, `step`, `placeholder`, `disabled` and so on. In `onChange`, `event.target.valueAsNumber` is the number, and `NaN` when the field is empty.

- **Steps.** The arrow keys go up and down by `step`, which is 1 unless you set it. A browser with a pointer also shows its own small arrows. A phone shows none.
- **Phone keyboard.** With `min` at zero or above, a phone shows its digit pad: without a decimal point for whole steps, with one when `step` or `min` has a fraction. Without `min`, or with a negative one, it shows the browser's own keyboard for a number, which has the minus sign. Set `inputMode` to choose yourself.
- **Mouse wheel.** A wheel turned over a focused field does not change the value: the field loses the focus instead.
- **Forced colours** (Windows' contrast themes). Invalid and disabled look as they do on an `Input`.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A quantity and an amount of money, in `Field` |
| `sizes` | The four heights |
| `states` | Empty, disabled and invalid |
| `disabled` | Disabled, beside one that can be used |

## Rules

1. **Give it a name** with `Field`, a `<label>` or `aria-label`, as every field.
2. **Put the unit or the currency in the label:** "Budget (THB)". Not in the placeholder.
3. **Set `min={0}` for an amount that cannot be negative.** It also gives a phone its digit pad.
4. **Set `step` for fractions:** `step="0.01"` for money. Without it the browser calls 12.5 invalid.
5. **Check the value again where it is saved.** A person can type past `min` and `max`.
6. **Keep the value as the text you were given** if you control it, and turn it into a number when you use it. Turning it into a number on every press loses "1." and "-" while they are typed.
7. **Do not restyle with `className`,** except to set a width. For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
