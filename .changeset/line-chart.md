---
"@8gn1/plugin-chart": minor
---

A second chart, `LineChart`: change over time, one line for each `Series`, with `ReferenceLine` to compare with.

- Its scale fits the numbers, with a little room above and below, so that values near 1,000 do not draw a flat line. The lowest tick says where it starts. `fromZero` asks for zero.
- A missing number leaves a gap. A number with a gap on both sides is a point alone.
- `showValues` writes each number over or under its point: all of them, or none where one would cover a line or another number.
- The legend, the tooltip, the keyboard and the table for a screen reader are those of `BarChart`.

**What looks different in `BarChart`:** nothing.

**What a client must add:** nothing. Import `LineChart` from `@8gn1/plugin-chart`.
