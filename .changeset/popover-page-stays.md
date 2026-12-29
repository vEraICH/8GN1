---
"@8gn1/ui": patch
---

**A panel that opens while another one closes no longer blanks the page.** When a popover closes, the browser gives the focus back to its button, and it does so before the popover is gone. Whatever that focus opened could take the whole app off the page: a `Tooltip` around a `PopoverTrigger` was enough, after Escape, in Chrome and Safari. So could an `onFocus` of yours that opens a `Popover`, a `DropdownMenu`, a `Combobox` or a `Toast`. Now the page stays, and the new panel opens a moment later.

A `DropdownMenu` that you open this way from another button's `onFocus` closes again at once in Chrome and Safari, because the focus is not in it.

If the browser refuses a panel even then, the panel counts as closed: `onOpenChange(false)` is called, and the error is in the console.
