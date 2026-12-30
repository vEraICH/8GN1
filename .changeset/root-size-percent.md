---
"@8gn1/ui": minor
---

A person's larger text setting now works. The theme's root size is `--root-fs: 93.75%`, not `15px`.

**What looks different.** Nothing, for a person who changed nothing: it is the same 15 pixels. For a person who made the text larger in their browser or phone, everything measured from the root grows with it: text, room and the height of controls, as with zoom. With the browser's text size at twice the usual, the root is 30 pixels.

**What breaks without an error.** A project that sets `--root-fs`, or a font size on `html`, in pixels keeps the old behaviour: the setting of the person does nothing. Give a percent. A screen that fixes a width or a height in pixels around 8GN1 parts may now cut or overlap for a person with large text.
