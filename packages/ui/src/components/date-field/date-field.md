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
| `format` (required) | `(iso: string) => string` |  | How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. What a person types reaches it as "YYYY-MM-DD", with a year of four digits; your own `value` as you gave it. |
| `emptyLabel` | `string` | `"No date"` | The words shown when there is no date. |
| `inline` | `boolean` | `false` | Read as text, as an inline Button does, for a row of details. Without it the field is framed, for a form. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |
| `className` | `string` |  |  |
| `id` | `string` |  |  |
| `aria-invalid` | `React.AriaAttributes['aria-invalid']` |  | Marks the date as wrong: the edge and the focus ring turn to the danger colour. Say why in a `Field`'s `error`. |

<!-- options:end -->

- `label`: the field's name for screen readers.
- `value`: the date as `YYYY-MM-DD`, or an empty string for no date. With no date it reads `emptyLabel`.
- `onValueChange`: called with the new value when the person has finished changing it.
- `format`: turns `YYYY-MM-DD` into the text shown. Required: the component has no date format of its own, so every date in your app reads the same way. See *What your functions are given*.
- `emptyLabel`: the words shown when there is no date, "No date" unless you give your own, such as your app's language.
- `inline`: read as text, as `Button variant="inline"` does. Without it the field is framed, with a calendar mark, and looks and measures as an `Input`.
- `size`: `xs`, `sm`, `md` (the default) or `lg`, the heights of every control.
- `id`: for tying a visible label to it. In a `Field` whose `htmlFor` is this `id`, the date also names the error or the hint for a screen reader.
- `aria-invalid`: marks the date as wrong, with the edge and the focus ring of an invalid `Input`, in both looks. Say what to do in the `error` of a `Field`.
- With forced colours (Windows' contrast themes) an invalid date has an edge of 2 pixels, also `inline`.

A date that does not fit on one line, as with large text on a phone, goes onto a second one and the field grows with it. In a `Table` it keeps its line and the column gets wider. An `inline` date always stays on one line. So keep what `format` writes short.

When `onValueChange` is called:

- Framed: on every change to a finished date, and when the date is cleared.
- `inline`, a day picked in the calendar: at once.
- `inline`, a date typed on the keyboard: on Enter, or on leaving the field. Not on each key.
- `inline`, on a touch screen: once, on leaving the field.
- Never when the value did not change. Escape puts the old value back.
- Never a date that is not finished: a part of it is missing, or its year is not 1000 to 9999. Leaving the field, or Enter, then brings the old date back.
- A date taken away part by part with the keyboard is reported as `""` on leaving the field or on Enter, in both looks. In Firefox two parts taken away are enough.

## What your functions are given

What a person types reaches `format` as `YYYY-MM-DD` with a year of four digits, and `onValueChange` as the same or an empty string.

- A date input also takes a year of five or six digits, which is one key too many. Neither function is given it. The field keeps what was typed, the words stay at the last date they read, and leaving the field or Enter brings the old date back. The old date is the one you hold: a framed field has already told you the four-digit dates typed on the way.
- A year is typed digit by digit, so `0002`, `0020` and `0202` come before `2027`. `format` is given them, because the words are all a person sees of the field. `onValueChange` is not: a year below 1000 is one on its way, or two digits for four.
- Not every browser makes a long year of extra digits: Firefox starts the year over, and one digit too many leaves `0007`. That is not reported either.
- Your own `value` is not checked: `format` is given it as it is. Anything but `YYYY-MM-DD`, such as a time stamp, may still be written out by your `format`, but the field itself stays empty, so the calendar opens on no date.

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
4. **Inside a dialog, pass `keepOpenWhileEditing` as `onEscapeKeyDown`.** Without it, Escape while typing a date closes the whole dialog. A framed field needs it too: it holds a draft while the date is not finished.
5. **Use it framed in a form and `inline` in a details panel.** In a form, also give it an `id` and a visible label.
6. **Include the value in `label`** wherever no label is tied to it: "Due: Fri 12 Mar". A horizontal `Field`'s label is not tied unless its `htmlFor` is this field's `id`.
7. **In a horizontal `Field`, set `size="sm"`** on an inline date, so its words are the size of the plain text around it.
8. **Do not build your own calendar on top of it.**
9. **Do not restyle with `className`,** except to set a width. For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
