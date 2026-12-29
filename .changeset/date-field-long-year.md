---
"@8gn1/ui": patch
---

`DateField`: a year typed one digit too long no longer reaches your app. An app whose `format` threw on it lost the whole page.

What a person types now reaches `format` only as `YYYY-MM-DD` with a year of four digits, and `onValueChange` as the same or `""`. Your own `value` is handed to `format` as it is, as before. This holds for both looks, for typing and for a date put in at once. While the field holds a longer year, it keeps what was typed, the words stay at the last date they read, and leaving the field or Enter brings the old date back.

A date that is not finished is no longer reported either, and leaving the field or Enter brings the old date back:

- A year below 1000. Before, `27` for the year was saved as `0027`, and in Firefox one digit too many was saved as `0007`.
- A date with a part missing. Before, a framed field reported `""` as soon as one part was removed, and in Firefox an `inline` field did so on leaving: the date was gone.

What changes without an error:

- A framed field no longer reports the days on the way (`""`, `0002-03-12`, `0020-03-12`) while a date is typed. A date taken away part by part is reported as `""` when the field is left, or on Enter.
- A person can no longer enter a year before 1000. Such a `value` of your own is still shown.
- A framed field now marks itself `data-unsaved` and `data-inline-editing` while the date is not finished. In a `Dialog`, pass `keepOpenWhileEditing` as `onEscapeKeyDown` for a framed field too, or Escape closes the dialog.
