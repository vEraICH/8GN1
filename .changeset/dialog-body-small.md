---
"@8gn1/ui": patch
---

Two small repairs in `DialogBody`.

- **It no longer jumps to the field.** When the body became lower, for one by a line in the footer, it scrolled to the field that had the focus also when the person had scrolled away to read. It now follows only a field that they see, write in or press.
- **Firefox no longer cuts the ring** of a field that stands flush with the body's edge, or up to 3 px over it: the body moves by those few pixels.

You change nothing.
