---
"@8gn1/ui": patch
---

The focus stays in an open dialog, and a table in a low dialog is no longer squeezed flat for a person who asked for less motion.

**What looks different**

- A `Dialog` with a `DialogBody` and something beside it, such as a `Table`, in a low window and with "reduce motion" on: it was a few pixels high and no row could be read. Now it is laid out as without the setting: it keeps its height and the whole window scrolls. In the same case the focus now also starts where it does without the setting, and a `DialogBody` that hands the scrolling to the window, or takes it back, keeps the line that is read and the field that has the focus.

**What breaks without an error** (all of it is about where the focus is)

- When the control that has the focus goes away, is hidden or is disabled in an open `Dialog`, `ConfirmDialog`, `PopoverContent` or the drawer of `Shell`, the focus was on the page. Now it is on that window itself, and the next Tab goes on from where the control stood. Code or a test that read `document.body` there reads the window now. A focus that you set in the same render, or in an effect of it, still comes first. A focus that you set later, after a timer, now moves it a second time.
- When the button that opened a dialog has gone by the time it closes, such as the "Delete" of a row that is deleted on confirm, and another dialog or a popover lies under it, the focus goes to that one and not to the page.
- A click on nothing beside an open `DropdownMenu`, in a dialog or in the popover around it, left the focus on the dialog or the popover. Now the menu's button has it.
- In a `DialogBody` that scrolls, a click on words beside an open `Popover` or `DropdownMenu` gives the focus back to the button, and no longer leaves it on the body.
- A menu that a click beside it closes in a dialog now closes when the button of the mouse comes up, not when it goes down, as a `Popover` does. A press that is dragged away leaves it open.

**What you must add**: nothing.
