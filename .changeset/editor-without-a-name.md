---
"@8gn1/plugin-markdown": patch
---

A `MarkdownEditor` with no `aria-label`, which only plain JavaScript can leave out, is no longer named "undefined" for a screen reader in Rich. It has no `aria-label` then. Still give it one.
