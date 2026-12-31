---
"@8gn1/ui": patch
---

On a phone, a tap on a small control beside another is now that control's.

A button, a tab, a segmented button, a switch and a radio option are pressed over at least 44 by 44 pixels, more than what is drawn. In a row, the later control's area lay over the edge of the one before it, and a tap there went to the neighbour. Nothing looks different, and there is nothing to change in your code.

**What behaves differently,** below 640 pixels, where one parent holds two or more of these controls:

- Their areas lie under what the parent shows. A tap on a control, a link or a field there is its own, and a tap in the room around the controls still presses one. Words or a spacer in the same parent take the part of an area that lies over them.
- The parent keeps its own order of what is on top. A `z-index` of yours inside it counts only inside it. **Look for a panel, a sheet or a window of your own that is written beside its button,** also one with `position: fixed`: it may now lie under the header of your app, or under the next row. Write it outside that parent, or use `Popover`, `DropdownMenu` or `Dialog`, which are not affected. A `mix-blend-mode` in there no longer mixes with what is behind the parent.
- A switched-off control there takes a press on itself and has no area of its own. Before, a tap on a switched-off button passed through it, to a neighbour's area or to what is behind, such as a row you made clickable. Safari's engine may still move a finger's tap to a button beside it, as before. With a mouse in a narrow window nothing changes here.

**Not repaired:** controls that are each in a wrapper of their own, controls in two rows under each other that are less than 40 pixels high, such as the actions in a low table, and controls straight in a part with `display: contents`, such as a `Density` without `asChild`. There a tap on the edge of a control can still press the next one, which in 0.1.1, without these areas, it did not. The same holds for two buttons straight in a form around a `DialogBody`: put them in a `DialogFooter`. And for a quarter of a second after a tap, in Chrome, the area of the button that was tapped can still lie over the edge of the one before it.

**One thing to look for.** The theme sees `display: contents` from a Tailwind class or a `style` attribute. If a style sheet of your own gives it to the part that holds two controls, what can be pressed there is only what is drawn. Give that part the `contents` class as well.
