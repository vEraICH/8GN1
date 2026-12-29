---
"@8gn1/ui": patch
---

`Popover` in a dialog gives the focus back to its own button when it closes, in Safari too. There it went to the dialog, and the Tab key started at its top. A click in the dialog on nothing gives it back as well, in every browser, and the popover now closes when that press ends and no longer when it begins. Safari does the same with a row or a section around the button that can take the focus: there, too, the button gets the focus after Escape or a button in the panel.

What a person presses or goes to keeps the focus, also a row, a card or a tab's panel around the button, and so does a place that you choose in `onOpenChange`. If you move the focus there, you are now told once that the popover closed, and not twice.
