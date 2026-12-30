---
"@8gn1/ui": patch
---

Small faults of `Popover` beside the focus:

- An owner that keeps it open is told **once** of a press outside, not two or three times.
- After Escape the button has the focus also when the field that had it was taken away. A button that is disabled or gone leaves it to the dialog, the row or the panel around.
- In Safari, a press on the words of a label around the button puts the focus in the panel.
- In Safari, words that you select in a dialog stay selected when that press closes the popover.
- A `Hint`, `Tooltip` or `HoverCard` **around** a whole popover no longer opens when the focus goes into the panel, so the first Escape closes the panel.

**What breaks without an error:** an owner that counted on the second call to close. A card or tooltip around a panel or a dialog no longer opens for the focus inside it.
