---
"@8gn1/ui": minor
---

New: `Combobox`, a field to type in to find one choice in a long list. It is built from `ComboboxInput`, `ComboboxContent`, `ComboboxItem`, `ComboboxGroup`, `ComboboxEmpty` and `ComboboxLoading`. Finding ignores capitals, accents and the kind of apostrophe, and can be switched off for a search on a server. At rest it looks and measures as `Input` does. On a phone the list stays clear of the keyboard. It uses the browser's own popover and brings no new dependency.

In a browser without the popover feature (iOS before 17, Chrome before 114, Firefox before 125) the list opens in a plain way, right behind its field: no movement, and a box that cuts off what is in it may cut the list too.
