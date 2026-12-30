---
"@8gn1/ui": minor
---

A person's larger text setting in their browser now works. The theme's root size is `--root-fs: 93.75%`, not `15px`. A phone's own text setting has not been tried, and nothing is promised about it.

**What looks different.** Nothing, for a person who changed nothing: it is the same 15 pixels. For a person who made the text larger in their browser, everything measured from the root grows with it: text, room and the height of controls, as with zoom. With the browser's text size at twice the usual, the root is 30 pixels.

- **The buttons of a dialog wrap.** When they do not fit in one row, `DialogFooter` and so `ConfirmDialog` put them on a second one, in the order they are written in. A button that is wider than the window by itself breaks its words and grows in height.
- **`usePhone` follows the person's text size,** as `sm:` does. It asked for 640 pixels; it asks `(width < 40rem)`, which is 640 pixels at the usual text size and 1280 at twice the size. `useMedia` is unchanged.

**What breaks without an error.** A project that sets `--root-fs`, or a font size on `html`, in pixels keeps the old behaviour: the setting of the person does nothing. Give a percent. A screen that fixes a width or a height in pixels around 8GN1 parts may now cut or overlap for a person with large text. A screen that asks for 640 pixels in its own code, beside `usePhone`, `sm:` or the shell, no longer agrees with them for that person.
