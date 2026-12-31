---
"@8gn1/plugin-markdown": patch
---

A `MarkdownEditor` with no `aria-label`, which only plain JavaScript can leave out, has no such attribute, in both modes. Still give it one: a screen reader has no other name for it.
