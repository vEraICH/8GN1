---
"@8gn1/ui": patch
---

The focus stays in an open dialog or popover when the control that has it is disabled, hidden or taken away.

**What breaks without an error** (all of it is about where the focus is)

- When the control that has the focus is disabled or hidden in an open `Dialog` or `ConfirmDialog`, the focus was on the page. Now it is on the dialog, as it was already when the control was taken away. In `PopoverContent` it was on the page in all three cases, and is now on the panel. The next Tab goes on from where the control stood. Code or a test that read `document.body` there reads the window now. A focus that you set in the same render, or in an effect of it, still comes first. A focus that you set later, after a timer, now moves it a second time.
- When the button that opened a dialog has gone by the time it closes, such as the "Delete" of a row that is deleted on confirm, and another dialog or a popover lies under it, the focus goes to that one and not to the page.
- A click beside an open `DropdownMenu` closes it when the button of the mouse comes up, not when it goes down. A press that is dragged away leaves it open.

**What you must add**: nothing.
