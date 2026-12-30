---
"@8gn1/ui": patch
---

Two small repairs in `DialogBody`.

- **It no longer jumps to the field.** When the body became lower, for one by a line in the footer, it scrolled to the field that had the focus also when the person had scrolled away to read. It now follows only a field that they see.
- **Firefox no longer cuts the ring** of a field that stands flush with the body's edge: the body moves by the 2 px.

You change nothing.
