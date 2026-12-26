# Chart

## Purpose

Three small charts: progress against scope over time (`BurnupChart`), a few values side by side (`BarChart`), and how individual items spread along one scale (`DotStrip`).

## Use when

- You are showing work done against the total over a period, with the total itself moving. Use `BurnupChart`.
- You are comparing a handful of totals, such as hours per week. Use `BarChart`: `horizontal` when the labels are long, `vertical` when they are short.
- You are showing where each item falls on a scale, such as days taken per item, and which are far from the rest. Use `DotStrip`.

## Do not use when

- You need another kind of chart: lines for several series, a pie, a stacked bar, anything with hover details or zooming. These three are all there is; do not bend them.
- There are one or two numbers. Write them.
- People need exact values for many items. Use a `Table`.
- You are showing load against a limit. Use `Workload`.

## Options

<!-- options:start -->

### BurnupChart

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `scope` (required) | `readonly BurnupPoint[]` |  | The stored start-of-day snapshots, oldest first. Drawn as HOLLOW points. |
| `done` (required) | `readonly BurnupPoint[]` |  |  |
| `now` (required) | `{ x: number; scope: number; done: number }` |  | The live point: the scope as its items are right now. Drawn FILLED with a halo, joined to the last snapshot by a DASHED segment, with a faint vertical line. Never a snapshot. |
| `end` | `number` |  | Where the scope ends (a cycle's last day, in the same x unit): the days after `now` are shaded. Omit for a rolling window. |
| `xTicks` (required) | `readonly { x: number; label: string }[]` |  |  |
| `formatY` (required) | `(value: number) => string` |  |  |
| `label` (required) | `string` |  | What the chart shows, in words. |
| `labels` (required) | `{ /** On the newest snapshot ('28 Nov, start of day · 38h'). */ lastPoint?: string; /** On the live point ('Now · 14:32 · 44h'). */ now: string; /** At the end of the scope line ('Scope 52h'). */ scopeEnd: string; /** On the shaded band ('Rest of the cycle'). */ rest?: string; }` |  |  |
| `legend` (required) | `{ scope: string; done: string; stored: string; live: string }` |  |  |
| `empty` | `React.ReactNode` |  | Drawn over the plot when there is no snapshot yet ("The line starts tomorrow"). |
| `integerAxis` | `boolean` |  | The axis counts whole things (items): the top is a multiple of four, so every grid line is a whole number. |

### BarChart

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `bars` (required) | `readonly Bar[]` |  |  |
| `orientation` (required) | `'horizontal' \| 'vertical'` |  | `horizontal`: a row per bar, labelled on the left (weeks). `vertical`: a column per bar (cycles). |
| `label` (required) | `string` |  | What the chart shows, in words. |
| `height` | `number` | `120` | Plot height in px, vertical only. |

### DotStrip

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `dots` (required) | `readonly Dot[]` |  |  |
| `max` (required) | `number` |  | The axis runs 0 to `max` in the same unit as the dots; the caller picks it so two strips can share one axis. |
| `median` (required) | `number` |  | The median as a dark tick; null when there is none to state. |
| `ticks` (required) | `readonly { value: number; label: string }[]` |  |  |
| `label` (required) | `string` |  |  |

<!-- options:end -->

`BurnupChart`:

- `scope` and `done` are the stored points, oldest first. `x` is in days from any starting point; only order and spacing matter.
- `now` is the live point: where scope and done stand at this moment. It is drawn filled and joined to the last stored point by a dashed line.
- `end` is where the period ends, in the same unit as `x`. The days after `now` are shaded. Leave it out for a rolling window.
- `xTicks` are the labels under the chart. `formatY` turns an axis value into text.
- `labels` are the words drawn on the chart: on the last stored point, on now, at the end of the scope line, and on the shaded part.
- `legend` is the four phrases under the chart.
- `empty` is a note drawn over the plot when there are no stored points yet.
- `integerAxis` is for counting whole things: every grid line lands on a whole number.

`BarChart`:

- `bars`: each has a `key`, a `label`, a `value` and a `valueLabel` (the text printed with the bar; you format it). `muted` draws the bar lighter, for a period that is not over.
- `orientation`: `horizontal` or `vertical`. Required.
- `height`: the plot height in pixels, for `vertical` only.

`DotStrip`:

- `dots`: each has a `key` and a `value`. `outlier` draws it in red.
- `max`: the axis runs from 0 to this. You choose it, so two strips can share an axis.
- `median`: drawn as a dark line. Pass `null` when there is none.
- `ticks`: the labels under the strip.

All three require `label`: what the chart shows, in words.

`niceMax(n)` rounds a number up to a tidy axis top. The charts use it; it is exported for a figure that must agree with one.

## Samples

| Sample | Shows |
| --- | --- |
| `burnup` | A burn-up over a fixed period, part of the way through |
| `burnupEmpty` | A burn-up with no stored points yet, counting items |
| `barsHorizontal` | Four horizontal bars, the last one not finished |
| `barsWithSentence` | Bars with the same figures in a sentence under them (rule 2) |
| `barsVertical` | Three vertical bars |
| `dotStrip` | Nine dots, a median and an outlier |

## Rules

1. **Write `label` as the finding, with its numbers:** "Hours done per week: 22, 31, 18, and 9 so far this week". A screen reader gets this and nothing else from the chart.
2. **State the same numbers in text on the page** near the chart, as the `barsWithSentence` sample does. A chart is a picture; nothing may depend on seeing it or on telling colours apart. The figures the chart prints, such as `valueLabel`, do not count: they are part of the picture, and a screen reader does not read them.
3. **You do the formatting.** The charts print the `valueLabel`, tick and `labels` text you give them and add no units.
4. **Give a burn-up real stored points and a separate `now`.** Do not put the live figure in `scope` or `done`; the hollow and filled points mean different things.
5. **Use `muted` only for a period that is not over,** and `outlier` only for a value you have a rule for.
6. **Give the chart's container a width.** The charts fill the width they are given; a burn-up narrower than 520 pixels switches to a shorter, tighter layout by itself.
7. **Do not change colours.** They come from the theme, so the charts follow light, dark and the brand colour. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
