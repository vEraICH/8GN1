---
"@8gn1/ui": patch
---

**The shell keeps the focus when the window is turned behind a dialog.** A dialog opened from the navigation, also one that stands outside it, the window made narrower or wider than 640 pixels, then the dialog closed: the focus was on the page, because what had it is hidden in the new width. It now goes to the menu button on a phone. At a desk it goes to what opened the dialog, or to the section's name when that is not seen. A `Shell` without a `ShellBar` does not do this. Where the dialog can give the focus back, nothing changes.

You change nothing.
