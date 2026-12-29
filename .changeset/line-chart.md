---
"@8gn1/plugin-chart": minor
---

A second chart, `LineChart`: change over time, one line for each `Series`, with `ReferenceLine` to compare with.

- Its scale fits the numbers, with a little room above and below, so that values near 1,000 do not draw a flat line. The lowest tick says where it starts. `fromZero` asks for zero.
- A missing number leaves a gap. A number with a gap on both sides is a point alone.
- `showValues` writes each number over or under its point, to one side where the line is steep: all of them, or none where one would cover a line or another number.
- While it loads, it shows the shape of a line.
- The legend, the tooltip, the keyboard and the table for a screen reader are those of `BarChart`.

**What looks different in `BarChart`:** a name in the legend that is longer than the chart ends in "…". Before, it made the chart wider than its place, and the page scrolled sideways. The tooltip, the table and a screen reader have the whole name. In a long run of rows, a press on a series drawn as a line now gives that series to `onSelect`, and not the first one, and a gap in the line stays open.

**What a client must add:** nothing. Import `LineChart` from `@8gn1/plugin-chart`.
