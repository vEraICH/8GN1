---
"@8gn1/ui": patch
---

An invalid `Select` now looks as an invalid `Input` does: with `aria-invalid="true"` it has the danger edge and focus ring. The words of a `Field`'s error are in the text shade of danger, which is easier to read.

On a phone, use size `sm` or larger for a `Select`: the browser cuts its letters at `xs`.
