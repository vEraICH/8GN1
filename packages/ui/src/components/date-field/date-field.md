# DateField

## Purpose

Lets a person pick one day with the device's own date picker.

## Use when

- A form needs a day: a due date, a start date.
- A details panel shows a day that can be changed in place: `inline`, in a `Field orientation="horizontal"`.

## Do not use when

- You need a time, a range of dates, or a calendar that marks certain days. This component picks one day, with the picker the device provides.
- The date cannot be changed. Show plain text.
- A plain date box in the browser's own format is enough. Use `Input` with `type="date"`.

## Options

<!-- options:start -->

### DateField

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The field's name for a screen reader. |
| `value` (required) | `string` |  | "YYYY-MM-DD", or "" for no date. |
| `onValueChange` (required) | `(value: string) => void` |  | Called once for each finished change. |
| `format` (required) | `(iso: string) => string` |  | How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. |
| `emptyLabel` | `string` | `"No date"` | The words shown when there is no date. |
| `inline` | `boolean` | `false` | Read as text, as an inline Button does, for a row of details. Without it the field is framed, for a form. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |
| `className` | `string` |  |  |
| `id` | `string` |  |  |

<!-- options:end -->

- `label`: the field's name for screen readers.
- `value`: the date as `YYYY-MM-DD`, or an empty string for no date. With no date it reads `emptyLabel`.
- `onValueChange`: called with the new value when the person has finished changing it.
- `format`: turns `YYYY-MM-DD` into the text shown. Required: the component has no date format of its own, so every date in your app reads the same way.
- `emptyLabel`: the words shown when there is no date, "No date" unless you give your own, such as your app's language.
- `inline`: read as text, as `Button variant="inline"` does. Without it the field is framed, with a calendar mark, and looks and measures as an `Input`.
- `size`: `xs`, `sm`, `md` (the default) or `lg`, the heights of every control.
- `id`: for tying a visible label to it.

When `onValueChange` is called:

- Framed: on every change.
- `inline`, a day picked in the calendar: at once.
- `inline`, a date typed on the keyboard: on Enter, or on leaving the field. Not on each key.
- `inline`, on a touch screen: once, on leaving the field.
- Never when the value did not change, and never for a half-typed date. Escape puts the old value back.

`keepOpenWhileEditing` is exported from the same file. Pass it as `onEscapeKeyDown` to a `DialogContent` or `ModalContent` that holds an inline `DateField`.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A framed date |
| `empty` | No date |
| `sizes` | The four heights, beside inputs |
| `inline` | Dates that read as text, in horizontal fields |

Press a sample to open your browser's calendar. It looks different in each browser and on each device.

## Rules

1. **Pass your app's one `format` function.** Do not write a new format for each field.
2. **`value` is always `YYYY-MM-DD` or an empty string.** Not a `Date`, not a time stamp. A day has no time zone; keep it a day.
3. **Save in `onValueChange`** of an `inline` field. It is called once per finished change, so it is safe to send to a server from there.
4. **Inside a dialog or modal, pass `keepOpenWhileEditing` as `onEscapeKeyDown`.** Without it, Escape while typing a date closes the whole dialog.
5. **Use it framed in a form and `inline` in a details panel.** In a form, also give it an `id` and a visible label.
6. **Include the value in `label`** wherever no label is tied to it: "Due: Fri 12 Mar". A horizontal `Field`'s label is not tied unless its `htmlFor` is this field's `id`.
7. **In a horizontal `Field`, set `size="sm"`** on an inline date, so its words are the size of the plain text around it.
8. **Do not build your own calendar on top of it.**
9. **Do not restyle with `className`,** except to set a width. For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
