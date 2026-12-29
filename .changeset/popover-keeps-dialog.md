---
"@8gn1/ui": patch
---

**A `Dialog` written inside a `Popover` now stays.** Before, it opened and was gone at once, together with the popover; so was one in the panel of a folded section of the `Shell`. Now the popover stays open under it. Escape, a press on the shade or a button of the dialog closes the dialog alone, and the focus goes back to its button, or to the popover's button if that one has gone.

Such a dialog lies inside the popover's panel in the page, not at the end of the page as other dialogs do. So it has the density and the theme of the place where the popover is. In a `<form>`, the fields of the dialog belong to that form, and Enter in one of them may send it. Closing the popover takes the dialog with it.
