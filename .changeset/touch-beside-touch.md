---
"@8gn1/ui": patch
---

On a phone, a tap on a small control beside another is now that control's.

A button below `lg`, a tab, a segmented button, a switch and a radio option are pressed over at least 44 by 44 pixels, more than what is drawn. In a row, the later control's area lay over the edge of the one before it, and a tap there went to the neighbour. Nothing looks different, and there is nothing to change in your code.

**What behaves differently,** below 640 pixels, where one parent holds two or more of these controls:

- Their areas lie under what the parent shows. A tap on a control, a link or a field there is its own, and a tap in the room around the controls still presses one. Words or a spacer in the same parent take the part of an area that lies over them.
- The parent keeps its own order of what is on top. A `z-index` of yours inside it counts only inside it: a panel of your own that opens from such a row may now be under what comes after the row. `Popover` and `DropdownMenu` are not affected.
- A switched-off control there takes a press on itself and has no area of its own. Before, a tap on a switched-off button passed through it, to a neighbour's area or to what is behind, such as a row you made clickable. Safari's engine may still move a finger's tap to a button beside it, as before.

**Not repaired:** controls that are each in a wrapper of their own, and controls straight in a part with `display: contents`, such as a `Density` without `asChild`. They behave as before.

**One thing to look for.** The theme sees `display: contents` from a Tailwind class or a `style` attribute. If a style sheet of your own gives it to the part that holds two controls, what can be pressed there is only what is drawn. Give that part the `contents` class as well.
