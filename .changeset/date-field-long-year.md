---
"@8gn1/ui": patch
---

`DateField`: a year typed one digit too long no longer reaches your app. An app whose `format` threw on it lost the whole page.

`format` is now only given `YYYY-MM-DD` with a year of four digits, and `onValueChange` the same or `""`. This holds for both looks, for typing and for a date put in at once. While the field holds a longer year, it keeps what was typed, the words stay at the last date they read, and leaving the field or Enter brings the old date back.

What changes without an error:

- A `value` that is not `YYYY-MM-DD`, such as a time stamp, now reads as `emptyLabel`. Before, it was handed to your `format`, while the field itself was already empty. Cut it to the day before you pass it.
- A framed field now marks itself `data-unsaved` and `data-inline-editing` while the year is too long. In a `Dialog`, pass `keepOpenWhileEditing` as `onEscapeKeyDown` for a framed field too, or Escape closes the dialog.
