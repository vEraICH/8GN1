# InlineDate

## Purpose

A date that reads as text and opens the browser's own date picker when pressed.

## Use when

- A details panel shows a date that can be changed in place: put it in a `Field orientation="horizontal"`.
- A form needs a date field: use it with `boxed`.

## Do not use when

- You need a time, a range of dates, or a calendar that marks certain days. This component picks one day, with the picker the device provides.
- The date cannot be changed. Show plain text.

## Options

<!-- options:start -->

### InlineDate

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  |  |
| `value` (required) | `string` |  | "YYYY-MM-DD", or "" for no date. |
| `onCommit` (required) | `(value: string) => void` |  |  |
| `format` (required) | `(iso: string) => string` |  | How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. |
| `className` | `string` |  |  |
| `id` | `string` |  |  |
| `boxed` | `boolean` |  | In a form: bordered, with the calendar mark. |

<!-- options:end -->

What each option does:

- `label`: the field's name for screen readers.
- `value`: the date as `YYYY-MM-DD`, or an empty string for no date.
- `onCommit`: called with the new value when the person has finished changing it.
- `format`: turns `YYYY-MM-DD` into the text shown. Required: the component has no date format of its own, so every date in your app reads the same way.
- `boxed`: gives it a border and a calendar mark, for use in a form.
- `id`: for tying a visible label to it.

When `onCommit` is called:

- A day picked in the calendar: at once.
- A date typed on the keyboard: on Enter, or on leaving the field. Not on each key.
- On a touch screen: once, on leaving the field.
- With `boxed`: on every change.
- Never when the value did not change, and never for a half-typed date. Escape puts the old value back.

`keepOpenWhileEditing` is exported from the same file. Pass it as `onEscapeKeyDown` to a `DialogContent` or `ModalContent` that holds an `InlineDate`.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A date that reads as text |
| `empty` | No date |
| `boxed` | The form look |
| `boxedEmpty` | The form look with no date |

Press a sample to open your browser's calendar. It looks different in each browser and on each device.

## Rules

1. **Pass your app's one `format` function.** Do not write a new format for each field.
2. **`value` is always `YYYY-MM-DD` or an empty string.** Not a `Date`, not a time stamp. A day has no time zone; keep it a day.
3. **Save in `onCommit`.** It is called once per finished change, so it is safe to send to a server from there.
4. **Inside a dialog or modal, pass `keepOpenWhileEditing` as `onEscapeKeyDown`.** Without it, Escape while typing a date closes the whole dialog.
5. **Use `boxed` in a form and leave it off in a details panel.** In a form, also give it an `id` and a visible label.
6. **Include the value in `label`, always in a horizontal `Field`,** and wherever else there is no visible label beside it: "Due: Fri 12 Mar". A row's visible label is not tied to the control, so `label` is all a screen reader hears.
7. **Do not build your own calendar on top of it.**
