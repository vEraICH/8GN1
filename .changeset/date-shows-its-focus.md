---
"@8gn1/ui": patch
---

A `DateField` now shows that it has the focus, also in Safari, where a framed one only changed its edge and an `inline` one showed nothing. The ring is that of an `Input`.

**What looks different.** A date also shows the ring after a press with a mouse or a finger, as a field that is written in does; an `inline` one gets its edge and surface then too. In Chromium the ring now stays while the calendar button inside the date has the focus. Nothing differs while a date does not have the focus.
