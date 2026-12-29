---
"@8gn1/plugin-chart": minor
---

The chart plug-in, with its first chart: `BarChart`, with `Series` and `ReferenceLine`. Grouped, stacked or sideways, with a series drawn as a line; a legend that shows and hides; a keyboard that reaches each point; a table of the same numbers for a screen reader; and `showValues`, off by default, to write the numbers on the bars. Private for now, so it is not published.

A stack has its total: with `showValues` on the bar, as the last row of the tooltip, and as the last column of the table. The table counts every series, the other two only those that are shown. A series drawn as a line is not counted. The word is "Total"; `totalLabel` changes it.

Words in Arabic, Hebrew and other scripts stand joined and in order in Safari. A word in the tooltip is broken only where it is longer than a line, and a number never.
