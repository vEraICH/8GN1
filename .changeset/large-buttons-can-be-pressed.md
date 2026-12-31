---
"@8gn1/ui": patch
---

On a phone, a large button is pressed over at least 44 by 44 pixels, as the smaller sizes are.

`Button` with `size="lg"`, with words or with an icon only, and the choices of a `SegmentedControl` with `size="lg"` had no area around them to press. As drawn, a large button is a quarter pixel short of 44 and a choice in a large segmented control about 2 pixels short; in an app that sets a tighter step of its own, both are under 40. Nothing looks different, and you add nothing. A place of your own for the button (`absolute`, `fixed`, `sticky`) still holds.

**What behaves differently,** below 640 pixels, for these two only:

- The button is now `position: relative`. Something inside it that you placed from a box further out is now placed from the button.
- Where one parent holds two or more controls with such an area, the parent keeps its own order of what is on top, as said for the smaller sizes: a `z-index` of yours inside it counts only inside it. Open a panel of your own with `Popover`, `DropdownMenu` or `Dialog`, or write it outside that parent.
- A switched-off large button beside another takes a press on itself, and no longer lets it through.

**Rows that hold small buttons.** On a phone, make them 40 pixels high or more; a `Table` with its own padding is. In a lower row the lower edge of a button presses the button below it. Nothing about that has changed; the instruction files now say it.
