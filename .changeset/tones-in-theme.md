---
"@8gn1/ui": minor
---

The theme gets tones. Five tones, `neutral`, `success`, `warning`, `danger` and `accent`, each with a mark, a pale fill (`-bg`) and a shade for words on the fill (`-text`).

Renamed: the colours `ok` and `warn` are now `success` and `warning`, with their `-bg` partners. Change `bg-ok` to `bg-success`, `text-warn` to `text-warning`, `var(--ok-bg)` to `var(--success-bg)`, and so on.

Removed: the five `pri-*` colours. No component used them after the priority icon left.
