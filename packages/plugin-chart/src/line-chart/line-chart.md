# LineChart

## Purpose

Shows how a number changes over time.

## Use when

- You show a change over days, months or years: what goes up, what goes down.
- You compare how a few numbers change beside each other.
- You show how near a number comes to a limit or a goal: a `ReferenceLine`.

## Do not use when

- You compare amounts that have no order, such as places or people. Use `BarChart`.
- There are a few months or years, and how large each one is matters more than the way it goes. Use `BarChart`.
- There is one number. Write the number.
- A person looks up exact values in many rows. Use `Table`.
- You show how far one thing has come. Use `Progress`.

## Options

<!-- options:start -->

### LineChart

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `x` (required) | `keyof Row & string` |  | The name of the value in each row that says what the row is: the month, the place. It is written as it is. |
| `children` (required) | `React.ReactNode` |  | What is drawn: `Series`, and `ReferenceLine`. |
| `data` (required) | `readonly Row[]` |  | The rows: a list of plain objects. |
| `label` (required) | `string` |  | The chart's name. Shown as its title, and always its name for a screen reader. |
| `hideTitle` | `boolean` | `false` | Do not show the name, where a title beside the chart says it already. |
| `description` | `string` |  | A line under the title: the unit, the period. |
| `format` | `(value: number) => string` |  | The app's one way to write a number. Without it a number is written with English commas. |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` | Its height. It always takes the width it is given. |
| `loading` | `boolean` | `false` | The numbers are on their way. |
| `emptyLabel` | `string` | `"No data"` | The words when `data` is empty. |
| `missingLabel` | `string` |  | The word for a number that is not there, for a screen reader and in a pie's list. Without it: "missing". |
| `onSelect` | `(point: ChartPoint<Row>) => void` |  | Called with the point a person presses, or chooses with the keyboard. |
| `fromZero` | `boolean` |  | Start the scale at zero. Without it the scale fits the numbers, so that a small change is seen. |
| `showValues` | `boolean` |  | Write its number at each point. Where one would cover a line or another number, none is written. |

### ReferenceLine

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `at` (required) | `number` |  | The value the line stands at. |
| `label` (required) | `string` |  | What the value is, in words. It is written on the line, with the value. |

### Series

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `field` (required) | `string` |  | The name of the number in each row. |
| `label` (required) | `string` |  | What the number is, in words: in the legend, the tooltip and the table. |
| `as` | `'line'` |  | In a `BarChart`: draw this one as a line over the bars. |

<!-- options:end -->

`onSelect` is given the point: `row` (the row as you gave it), `index`, `field` and `value`.

A chart with one `Series` is drawn in the theme's accent, the brand's colour, and one with two or more in the chart colours, also while the legend hides all but one.

There is no option for a colour, a second axis, a curved line, or switching off the table. That is on purpose.

## Composition

```
LineChart            the title, the legend, the drawing, and the table for a screen reader
├── Series           one line each, 1 to 6, in the order of the colours
└── ReferenceLine    a line to compare with, optional
```

`Series` and `ReferenceLine` stand directly inside the chart, or in a fragment or a condition. A component of your own around them is not read. `as` on a `Series` is for `BarChart` and does nothing here.

```tsx
<LineChart data={months} x="month" label="Containers, by month">
  <Series field="landed" label="Landed" />
  <Series field="sent" label="Sent" />
  <ReferenceLine at={580} label="Record" />
</LineChart>
```

## Samples

| Sample | Shows |
| --- | --- |
| `default` | One line, on a scale that fits it |
| `two` | Two lines, with the legend |
| `close` | Small changes of large numbers, with a line to compare with |
| `fromZero` | `fromZero` |
| `missing` | Numbers that are missing: gaps, and a point that stands alone |
| `belowZero` | Above and below zero, with `showValues` |
| `values` | `showValues` |
| `loading` | While the numbers are on their way |
| `six` | Six lines, the most |
| `many` | Two hundred points |
| `rightToLeft` | A page that is read from right to left |
| `still` | One point, and a number that never changes |
| `densities` | Compact and comfortable |

## Rules

1. **Let `label` say what is counted and by what:** "Containers landed, by month". It is the chart's only name for a screen reader. With `hideTitle` it is still needed.
2. **Give the rows in the order of time.** The chart does not sort them. `x` is written as it is, so give `"March"`, not a date object. The rows stand evenly: give a row for each step, with `null` where nothing is known, or a gap in time is not seen.
3. **Know that the scale does not start at zero.** It fits the numbers, with a little room, so that values near 1,000 do not draw a flat line. A small change then looks large: the lowest tick says where the scale starts. When a person hides a line, the scale fits the ones that are left. Give `fromZero` when the size matters as much as the change, such as money or how full something is.
4. **A line to compare with is always in the scale.** One far from the numbers flattens the lines. Leave it out then, and say the goal in `description`.
5. **Give numbers as numbers.** `"12"` in quotes counts as missing. Use `null` for a number that is not known: the line has a gap there, the tooltip says `–`, and the table says `missing` (`missingLabel` changes the word). Use `0` only for none. A number with a gap on both sides is a point alone.
6. **Turn on `showValues` when the exact number matters and there are few points,** best with one line. Each stands over or under its point, to one side where the line is steep. The numbers are drawn all or none: where one would cover a line, a point or another number, none is written, so never say "see the number on the chart" in your text.
7. **Keep to a few lines.** Six are the most, and lines that cross or lie on each other are told apart only by their colour, the legend and the tooltip: a line that is the same as a later one is under it. Three or four are read well.
8. **Everything in one chart has one unit.** There is one axis. For two units, use two charts.
9. **Keep the series and their order the same.** The colours go by place, so when one is taken out, those after it change colour.
10. **Give `format` when a number has a unit or another language.** It writes every number, on the axis too, so keep it short, and let it tell near numbers apart: `฿1,240.5M` and not `฿1.2bn`, or two ticks of a fitted scale read the same. The chart says so on the console in development.
11. **Use `loading` for the first load.** On a refresh leave the old numbers standing: a chart that vanishes and returns is hard to compare.
12. **Say why in `emptyLabel`** and what to do about it: "No boats this week".
13. **With `onSelect`, show the same detail somewhere a person can reach without it.** A point does not look like a button.
14. **Set width on a container.** Do not give the chart a height by class; use `size`.

## Keyboard and screen reader

With forced colours (Windows' contrast themes) the point the keyboard or the pointer is on has an outline in the colour of the text.

The drawing is one stop for the Tab key.

| Key | Does |
| --- | --- |
| Left, Right | The row before, the row after |
| Up, Down | The line before, the line after |
| Home, End | The first row, the last row |
| Enter, Space | `onSelect` for the point |
| Escape | Closes the tooltip |

From right to left, Left and Right follow the reading direction.

A table of the same numbers is always in the page for a screen reader. A line that is hidden with the legend stays in it.

## What this plug-in cannot promise

- **That the numbers are right,** or that the title says what they are.
- **That a newer Recharts draws the same.** Our tests hold for the proven versions, which `manifest.json` in the package names.
- **Speed with thousands of rows.** Sum them up first.
