---
"@8gn1/ui": minor
"@8gn1/plugin-chart": patch
"@8gn1/plugin-markdown": patch
---

One way to mirror a drawing from right to left, for ours and for yours. No code has to change.

**What is new**

- The theme gives a number, `--mirror`: `1` from left to right and `-1` from right to left, by the nearest `dir`.
- The class `mirrored` turns a drawing over where the text runs from the right. For a sign that is turned or moved, work it out: `rotate: calc(var(--mirror) * -90deg)`. A later `scale-*` class in `cn()` replaces `mirrored`.

**What looks different**

- The arrows and signs of `Breadcrumbs` and `Shell`, the drawer of `Shell`, the bars, the line of a `Sparkline` and the list and quote signs of `MarkdownEditor` follow the nearest `dir`. So they are right also in a part from left to right of a page from right to left, and in a page built with Vite's own settings.

**Works differently, without an error**

- `dir="auto"`, and a direction set in CSS alone, are not followed. Say `dir="rtl"` or `dir="ltr"`.
- If you have a class of your own called `mirrored`, rename it: the theme has one now.
