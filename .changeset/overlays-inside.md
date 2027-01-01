---
"@8gn1/ui": patch
---

Two things now close one at a time:

- In a `Dialog` and in the drawer of a `Shell`, a press on the shade while the calendar of a `DateField` is open closes the calendar only, and the window stays with what was written in it. The next press closes the window. This holds in a browser that knows the selector `:open`.
- In a browser without the popover feature, Escape with a tooltip or a hover card open in a `Popover` closes that one only. It closed the popover with it.
