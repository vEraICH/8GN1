# BarChart

## Purpose

Shows amounts side by side, so that a person sees which is larger.

## Use when

- You compare amounts: containers by month, departures by quay.
- You show what a whole is made of, for a few rows: `stacked`.
- You compare amounts with a goal: a `Series` drawn `as="line"`, or a `ReferenceLine`.

## Do not use when

- You show change over many days, months or years. Use `LineChart`.
- There is one number. Write the number.
- A person looks up exact values in many rows. Use `Table`.
- You show how far one thing has come. Use `Progress`.

## Options

<!-- options:start -->

### BarChart

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `stacked` | `boolean` |  | Put the bars of one row on top of each other, to show the whole. |
| `orientation` | `'vertical' \| 'horizontal'` | `"vertical"` | `vertical` bars stand on a line. `horizontal` ones run sideways, for long names. |
| `showValues` | `boolean` |  | Write its number on each bar, or on a stack its total. Where they do not all fit, none is written. |
| `totalLabel` | `string` |  | The word for the total of a stack, in the tooltip and the table. Without it: "Total". |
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

There is no option for a colour, a second axis, or switching off the table. That is on purpose.

## Composition

```
BarChart             the title, the legend, the drawing, and the table for a screen reader
├── Series           what is drawn, 1 to 6, in the order of the colours
└── ReferenceLine    a line to compare with, optional
```

`Series` and `ReferenceLine` stand directly inside the chart, or in a fragment or a condition. A component of your own around them is not read.

```tsx
<BarChart data={months} x="month" label="Containers, by month">
  <Series field="landed" label="Landed" />
  <Series field="sent" label="Sent" />
  <ReferenceLine at={580} label="Record" />
</BarChart>
```

## Samples

| Sample | Shows |
| --- | --- |
| `default` | One series |
| `grouped` | Two series side by side, with the legend |
| `stacked` | The parts of a whole |
| `sideways` | `orientation="horizontal"`, for long names |
| `sidewaysStacked` | Sideways and stacked |
| `withLines` | A series drawn as a line, and a line to compare with |
| `twoLines` | Two lines to compare with, close together |
| `rightToLeft` | Upright and sideways on a page that is read from right to left |
| `values` | `showValues` with one series |
| `valuesStacked` | `showValues` on stacks: the totals |
| `valuesSideways` | `showValues` with sideways bars |
| `valuesGrouped` | `showValues` with two series, and below zero |
| `six` | Six series, the most |
| `belowZero` | Below zero, zero, and a missing number |
| `format` | Numbers written the app's own way |
| `many` | Sixty rows |
| `longNames` | Long names that lean |
| `one` | One row |
| `sizes` | The three heights |
| `inACard` | In a card that has the title |
| `densities` | Compact and comfortable |
| `loading` | While the numbers are on their way |
| `empty` | Nothing to show |
| `select` | `onSelect` |

## Rules

1. **Let `label` say what is counted and by what:** "Containers landed, by month". It is the chart's only name for a screen reader. With `hideTitle` it is still needed.
2. **Choose `orientation="horizontal"` for names of things:** when they are longer than a word, or more than about five and the chart is seen on a phone. Upright, long names wrap, then lean, then are cut. Above twelve rows only some names are written. Sideways the height decides: `sm` has room for 9 names, `md` for 16, `lg` for 25; with more, only some are written. The tooltip and the table have them all.
3. **Turn on `showValues` when the exact number matters and there are few bars,** best with one series. The numbers are drawn all or none: on a narrow screen they may be gone, so never say "see the number on the bar" in your text.
4. **Give numbers as numbers.** `"12"` in quotes counts as missing. Use `null` for a number that is not known and `0` for none. The drawing has no bar for either; the tooltip says `–` for the first and the table says `missing` (`missingLabel` changes the word), and both say `0` for the second, and so does `showValues`, which writes only the `0`.
5. **Write dates and names yourself, in the row.** `x` is written as it is, so give `"March"`, not a date object.
6. **Give `format` when a number has a unit or another language.** It writes every number, on the axis too, so keep it short: `฿1.2M`, not `1,200,000 baht`.
7. **Stack only parts of one whole,** in one unit. Do not stack a total with its parts: the chart adds them up itself, in the tooltip and the table. A series drawn as a line is not in that total. The total in the table counts every series, and the one in the tooltip and on the bar only those that are shown. In another language, give `totalLabel`.
8. **Everything in one chart has one unit.** There is one axis. For two units, use two charts.
9. **Keep the series and their order the same.** The colours go by place, so when one is taken out, those after it change colour. To leave one out for a while, let the person hide it in the legend: then the others keep theirs.
10. **Compare with one line, or two.** Two that are close stand under each other. With more, where there is no room, the numbers are left out first and then the names; the table has them all.
11. **More than six series is an error in development.** Put the smallest together as "Other", or use a table.
12. **Use `loading` for the first load.** On a refresh leave the old numbers standing: a chart that vanishes and returns is hard to compare.
13. **Say why in `emptyLabel`** and what to do about it: "No boats this week".
14. **With `onSelect`, show the same detail somewhere a person can reach without it.** A bar does not look like a button. It is not a field either: in a disabled `<fieldset>` the legend is off, and `onSelect` still answers.
15. **Set width on a container.** Do not give the chart a height by class; use `size`.

## Keyboard and screen reader

With forced colours (Windows' contrast themes) the bar the keyboard or the pointer is on has an outline in the colour of the text.

The drawing is one stop for the Tab key.

| Key | Does |
| --- | --- |
| Left, Right | The row before, the row after |
| Up, Down | The series before, the series after |
| Home, End | The first row, the last row |
| Enter, Space | `onSelect` for the point |
| Escape | Closes the tooltip |

With `horizontal` the two pairs of arrows change places. From right to left, Left and Right follow the reading direction.

A table of the same numbers is always in the page for a screen reader. A series that is hidden with the legend stays in it.

## What this plug-in cannot promise

- **That the numbers are right,** or that the title says what they are.
- **That a newer Recharts draws the same.** Our tests hold for the proven versions, which `manifest.json` in the package names.
- **Speed with thousands of rows.** Sum them up first; bars thinner than a pixel say nothing.
