---
"@8gn1/ui": patch
---

**No panel is larger than the window.** With text at 200 % on a phone, a menu, a list or a popover was wider than the screen and its words were cut. This holds for `Popover`, `DropdownMenu`, `Combobox`, `Tooltip` and `HoverCard`.

What looks different, only for a panel that did not fit. A panel that fits looks as before:

| Before | Now |
|---|---|
| Wider than the window, also by `min-width` or a width of yours | As wide as the window, and it scrolls in itself |
| A very long word hung out of its panel | The word is broken. Not in a table, and in a row not when the panel has a scroll bar of yours |
| `Popover`, `Tooltip`, `HoverCard` taller than the room beside its control: partly off the screen | Cut to the room, and it scrolls. With less room than 8rem it is 8rem high and lies over its control |
| Beside its control (`side="left"` or `"right"`) with room on neither side: partly off the screen | Below or above its control |

**What breaks without an error:** such a panel gets `min-width`, `max-width`, `max-height`, `overflow`, `overscroll-behavior` and `overflow-wrap` in its `style`, over your classes. While it is cut, something in it that hangs outside its edge is no longer seen.
