---
"@8gn1/ui": patch
---

**The shell keeps the focus when the window is turned behind a dialog.** A dialog opened from the navigation, the window made narrower or wider than 640 pixels, then the dialog closed: the focus was on the page, because what had it is hidden in the new width. It now goes to the menu button on a phone, and to the section's name at a desk. Where the dialog can give the focus back, nothing changes.

You change nothing.
