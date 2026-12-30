---
"@8gn1/ui": patch
---

A popover that is open is now seen, or says that it is closed, when a `Dialog` or the drawer of the `Shell` opens. In Safari it could count as open and not be on the screen, and its button did nothing at the first press.

- **`<Dialog defaultOpen>` with a `Popover` in it that is open from the start** shows both, in every browser. Before, Chrome and Firefox closed the popover and called `onOpenChange(false)`; Safari showed nothing and called nothing. Now `onOpenChange` is not called.
- **What may surprise you:** the focus is then in that popover, on its first field, and not on the first field of the dialog. `onOpenAutoFocus` of the dialog is not asked, as for a field with `autoFocus`. To keep the focus in the dialog, give its field `autoFocus` and prevent the event of `onOpenAutoFocus` on `PopoverContent`, or do not open the popover from the start.
- **A `Dialog` that opens beside an open popover,** from the `onBlur` of a field in it for example, closes the popover. In Safari `onOpenChange(false)` is now called, as in the other browsers. A popover that you keep open comes back there too, over the dialog.
