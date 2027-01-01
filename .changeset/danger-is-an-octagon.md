---
"@8gn1/ui": patch
---

The sign of a danger has a shape of its own: "!" in an octagon. A neutral and an accent sign are an "i" in a circle, a success a tick in a circle, a warning "!" in a triangle. So a tone is told by its outline too, and not by its colour alone.

You see it in the new `Banner` with `tone="danger"`, and, only with forced colours (Windows' contrast themes), in a `Toast` with `variant="danger"` and a failure of `useToast`. An `icon` of your own on a `Banner` takes the place of ours. A screen reader does not read the sign.
