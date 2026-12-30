---
"@8gn1/ui": patch
---

Popover: one press closes one thing, and a tick in a DropdownMenu without a size is seen.

**What looks different**

- A `DropdownMenu`, a `Popover`, a `Combobox` list or the calendar of a `DateField` open over a `Popover`: a press on an empty place closes that one only. The next press closes the popover. Before, one press closed both. (The calendar: only in a browser that knows the selector `:open`.)
- A press on a button, a link or a field outside does what it did: it closes everything and does its own work.
- A drawing in `DropdownMenuItemIndicator` with no size of its own is now 4 spacing steps, as in a `Button`. It was 0 by 0.

**What breaks without an error**

A `Popover` that holds a `DropdownMenu`, a `Combobox`, a `DateField` or another `Popover` is now `popover="manual"` and is closed by our code. In such a popover:

- a press on something with a click handler of your own and no role, such as a table row, a card or a drawing, counts as an empty place while a menu is open over the popover: the handler runs, the menu closes and the popover stays. A role, such as `role="button"`, or `tabIndex={0}` makes it one that closes both;
- it stays when a popover of your own opens and takes no focus;
- a popover or a dialog of your own that lies in it inside a shadow root is not seen: one Escape closes it and the popover together;
- it stays on Escape when a field in it stops the key (`stopPropagation`), also an inline `DateField` that holds a draft: the first Escape only puts the date back.

A `Popover` that holds none of these is as before.

**What your own tests notice**

The panel of such a popover has `popover="manual"` and `data-8gn1-popover-held`.
