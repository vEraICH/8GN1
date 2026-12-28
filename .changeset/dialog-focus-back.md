---
"@8gn1/ui": patch
---

`Dialog`, `ConfirmDialog` and `Modal` give the focus back when they close, also when they were opened with `open` and have no trigger of their own. Before, nothing had the focus then, and a person who uses the keyboard began again at the top of the page.

The focus goes to what had it when the window opened. It stays where it is when your code has moved it, and when you prevent `onCloseAutoFocus`. When that element is gone, nothing gets the focus, as before. A window with a `DialogTrigger` or `ModalTrigger` does what it did. `Dialog` and `Modal` with `modal={false}` that were opened with `open` still lose the focus.
