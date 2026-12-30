---
"@8gn1/plugin-chart": minor
---

A fourth chart, `Sparkline`: the shape of a change, small, in a line of text, a table's cell or a card.

- It takes `data`, `field` and `label`. No title, no axes, no legend, no tooltip, and the keyboard does not stop at it.
- Its scale fits the numbers, and `fromZero` asks for zero. A missing number leaves a gap, and a number alone is a dot.
- `size`: `sm` and `md` stand in a line of text without making it higher; `lg` is for a card. A class sets its width.
- A screen reader has a table of the numbers, named by `label`.
- It is drawn on a server's page as it is in a browser: nothing is measured.

**What a client must add:** nothing beyond the plug-in's stylesheet. Import `Sparkline` from `@8gn1/plugin-chart`.
