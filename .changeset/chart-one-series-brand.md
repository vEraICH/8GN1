---
"@8gn1/plugin-chart": minor
---

A chart with one series is drawn in the brand's colour, the theme's accent (`--brand-accent`, the classes `fill-primary` and `stroke-primary`). This holds for a `BarChart`, a `LineChart` and every `Sparkline`. It was the first chart colour, a blue.

**What looks different**

| | Before | Now |
|---|---|---|
| Light | `#257de0` | `#6E4FD4`, or your `--brand-accent` |
| Dark | `#338ced` | `#7C5CE0`, or your `--brand-accent` |

The bars, the line, its points, and the mark beside the name in the tooltip. Sizes are the same in both densities and on a phone.

A chart with two or more `Series` keeps the chart colours, also while the legend hides all but one. A `PieChart` keeps them, also with one slice. With forced colours nothing changes.

**What changes without an error**

- A chart that gets a second series while it is shown changes the first one from the accent to the first chart colour, and back when the second is taken away.
- A screen that used the blue to match something of its own, such as a key drawn by hand with `bg-chart-1` beside a chart of one series, no longer matches it. Use `bg-primary`.
- A `Sparkline` in a primary `Button` has the colour of the button and cannot be seen. Give the button another `variant`.
- Charts of one series beside each other are now all in one colour.

**What a client must add:** nothing. An app whose accent is very close to its background in one theme gives a lighter or darker `--brand-accent` for that theme, or a chart of one series is hard to see there.

**What your own tests will notice:** the marks of a chart with one series, and a `Sparkline`, have the class `fill-primary` or `stroke-primary` where they had `fill-chart-1` or `stroke-chart-1`.
