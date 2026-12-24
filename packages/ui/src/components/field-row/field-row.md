# FieldRow

## Purpose

One row of a details panel: a label on the left and its value on the right.

## Use when

- You are listing the properties of one item in a side panel or a narrow column: owner, status, dates, estimate.

## Do not use when

- You are building a form that is filled in and submitted. Use `Field`, which puts the label above the input and has room for hints and errors.
- The values are long text. The value column is narrow.
- You are showing many items with the same properties. Use `Table`.

## Options

<!-- options:start -->

### FieldRow

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  |  |
| `children` (required) | `React.ReactNode` |  |  |

<!-- options:end -->

- `label`: the property's name. It is 72 pixels wide, 96 on a phone.
- `children`: the value. Usually an `InlineValue`, an `InlineDate`, or plain text.

On a phone, rows are taller (48 pixels) and separated by a line.

## Samples

| Sample | Shows |
| --- | --- |
| `rows` | Three rows with values that can be changed |
| `readOnly` | A value that cannot be changed, next to one that can |

## Rules

1. **Keep labels to one short word or two.** The label column is narrow and does not wrap well.
2. **The label is not tied to the control.** Name the value itself with `aria-label`, including the label and the value: "Owner: Robin Stone".
3. **Give plain text values `className="block px-2"`,** so they line up with `InlineValue`s in the rows around them.
4. **Stack rows directly, with nothing between them.** The rows carry their own spacing.
5. **One value per row.**
