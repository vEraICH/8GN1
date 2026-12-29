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
| `value` (required) | `string` |  | "YYYY-MM-DD", or "" for no date. Anything else reads as no date. |
| `onValueChange` (required) | `(value: string) => void` |  | Called once for each finished change. |
| `format` (required) | `(iso: string) => string` |  | How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. Always given "YYYY-MM-DD", with a year of four digits. |
| `emptyLabel` | `string` | `"No date"` | The words shown when there is no date. |
| `inline` | `boolean` | `false` | Read as text, as an inline Button does, for a row of details. Without it the field is framed, for a form. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |
| `className` | `string` |  |  |
| `id` | `string` |  |  |

<!-- options:end -->

- `label`: the field's name for screen readers.
- `value`: the date as `YYYY-MM-DD`, or an empty string for no date. With no date it reads `emptyLabel`, and so does anything that is not `YYYY-MM-DD`.
- `onValueChange`: called with the new value when the person has finished changing it.
- `format`: turns `YYYY-MM-DD` into the text shown. Required: the component has no date format of its own, so every date in your app reads the same way. See *What your functions are given*.
- `emptyLabel`: the words shown when there is no date, "No date" unless you give your own, such as your app's language.
- `inline`: read as text, as `Button variant="inline"` does. Without it the field is framed, with a calendar mark, and looks and measures as an `Input`.
- `size`: `xs`, `sm`, `md` (the default) or `lg`, the heights of every control.
- `id`: for tying a visible label to it.

When `onValueChange` is called:

- Framed: on every change.
- `inline`, a day picked in the calendar: at once.
- `inline`, a date typed on the keyboard: on Enter, or on leaving the field. Not on each key.
- `inline`, on a touch screen: once, on leaving the field.
- Never when the value did not change. Escape puts the old value back.
- A half-typed date is never reported by an `inline` field. A framed one may report `""` while a part of the date is being typed.
- Never a year longer than four digits.

## What your functions are given

`format` is always given `YYYY-MM-DD` with a year of four digits, and `onValueChange` the same or an empty string.

- A date input also takes a year of five or six digits, which is one key too many. Neither function is given it. The field keeps what was typed, the words stay at the last date they read, and leaving the field or Enter brings the old date back. The old date is the one you hold: a framed field has already told you the four-digit dates typed on the way.
- A year is typed digit by digit, so `0002`, `0020` and `0202` come before `2027`. They are dates of four digits, and `format` is given them; `onValueChange` too in a framed field. An `inline` field reports only the finished one. If your app has a first or last possible date, check it where you save.
- Not every browser makes a long year of extra digits: Firefox starts the year over, so two digits too many leave a year such as `0077`. It is a date of four digits, and it is reported as one. The same check catches it.
- The year is counted, not the calendar: a `value` of your own such as `2027-02-30` reaches `format` as it is.
- `new Date(Date.UTC(year, month, day))` reads a year below 100 as 1900 and more. Do not let it decide what is saved.

`keepOpenWhileEditing` is exported from the same file. Pass it as `onEscapeKeyDown` to a `DialogContent` that holds an inline `DateField`.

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
4. **Inside a dialog, pass `keepOpenWhileEditing` as `onEscapeKeyDown`.** Without it, Escape while typing a date closes the whole dialog. A framed field needs it too: it holds a draft while the year is too long.
5. **Use it framed in a form and `inline` in a details panel.** In a form, also give it an `id` and a visible label.
6. **Include the value in `label`** wherever no label is tied to it: "Due: Fri 12 Mar". A horizontal `Field`'s label is not tied unless its `htmlFor` is this field's `id`.
7. **In a horizontal `Field`, set `size="sm"`** on an inline date, so its words are the size of the plain text around it.
8. **Do not build your own calendar on top of it.**
9. **Do not restyle with `className`,** except to set a width. For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
