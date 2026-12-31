---
"@8gn1/ui": minor
---

A screen reader now says a `Field`'s error or hint with its control: with `htmlFor`, the control with that `id` names the message in `aria-describedby` by itself (`Input`, `Textarea`, `Select`, `Checkbox`, `NumberInput`, `DateField`, `ComboboxInput`, `PeoplePicker`). You write nothing more. What you put in `aria-describedby` yourself stays, and comes first.

`DateField` takes `aria-invalid`, with the edge and the focus ring of an invalid `Input`.

**What you may meet.** The message of a `Field` with `htmlFor` has the `id` `<htmlFor>-message`: use it for a control of your own, and do not give that `id` to something else. A test that compares a control's description or attributes will see the new `aria-describedby`. If you tied a message to a control in a `Field` by hand, a screen reader may now say both. `Field`, `Input`, `Textarea`, `Select` and `Checkbox` are now marked `"use client"`, as the other components with state are.
