# PieChart

## Purpose

Shows the parts of one whole.

## Use when

- You show what one whole is made of, in a few parts: cargo by kind, boats by flag.
- One or two parts are much larger than the rest, and that is the point.

## Do not use when

- You compare amounts that are not parts of one whole, or parts that are near each other in size. Use `BarChart`: lengths are compared more easily than angles.
- A number may be below zero. Use `BarChart`.
- You show a change over time. Use `LineChart`.
- There are many parts and each matters. Use `Table`.
- You show how far one thing has come. Use `Progress`.

## Options

<!-- options:start -->

### PieChart

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `data` (required) | `readonly Row[]` |  | The rows: a list of plain objects. |
| `label` (required) | `string` |  | The chart's name. Shown as its title, and always its name for a screen reader. |
| `hideTitle` | `boolean` | `false` | Do not show the name, where a title beside the chart says it already. |
| `description` | `string` |  | A line under the title: the unit, the period. |
| `format` | `(value: number) => string` |  | The app's one way to write a number. Without it a number is written with English commas. |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` | Its height. It always takes the width it is given. |
| `loading` | `boolean` | `false` | The numbers are on their way. |
| `emptyLabel` | `string` | `"No data"` | The words when `data` is empty. |
| `missingLabel` | `string` |  | The word for a number that is not there, for a screen reader and in a pie's list. Without it: "missing". |
| `name` (required) | `keyof Row & string` |  | The name of the value in each row that says what the row is: the place, the kind. It is written as it is. |
| `value` (required) | `keyof Row & string` |  | The name of the number in each row. |
| `donut` | `boolean` | `false` | A ring instead of a full circle. |
| `formatShare` | `(share: number, places: number) => string` |  | How a share is written. `share` is a part of 1, as `Intl.NumberFormat` takes it (a half is 0.5), and `places` is how many decimals the chart wants. Without it shares are written the English way. |
| `otherLabel` | `string` |  | The word for the slice that holds the smallest ones, past six. Without it: "Other". |
| `totalLabel` | `string` |  | The word for the whole, in the tooltip and the table. Without it: "Total". |
| `onSelect` | `(point: PiePoint<Row>) => void` |  | Called with the slice a person presses, or chooses with the keyboard. |

<!-- options:end -->

`onSelect` is given the slice. For one row it is `row` (the row as you gave it), `index`, `field` (the `value` you named) and `value`. For "Other", `row` and `index` are `null`, `value` is what its rows add up to, and `other` holds a point for each row in it that has a number over zero, the largest first:

```tsx
onSelect={(point) => (point.row === null ? showList(point.other.map((one) => one.row)) : show(point.row))}
```

There is no option for a colour, for which slices are folded, for numbers on the slices, or for switching off the list or the table. That is on purpose.

## Composition

A pie has no parts written inside it.

```
PieChart             the title, the list of slices, the circle, and the table for a screen reader
```

```tsx
<PieChart data={cargo} name="kind" value="tonnes" label="Cargo landed, by kind" />
```

## Samples

| Sample | Shows |
| --- | --- |
| `default` | Four slices, with the list |
| `donut` | A ring |
| `other` | More than six rows: "Other" |
| `uneven` | One part that is nearly all of it |
| `missing` | A missing number and a zero |
| `one` | One part |
| `allZero` | Nothing to make a whole of |
| `format` | `format` and `totalLabel` |
| `loading` | While the numbers are on their way |
| `empty` | No data |
| `longNames` | Long names, thirteen digits, one name twice |
| `rightToLeft` | A page that is read from right to left |
| `sizes` | `sm` and `lg` |
| `densities` | Compact and comfortable |

## Rules

1. **Let `label` say what the whole is and what it is cut by:** "Cargo landed, by kind". It is the chart's only name for a screen reader. With `hideTitle` it is still needed.
2. **Give one row for each part,** with its number as a number, not yet summed up into shares: the chart works them out. `"12"` in quotes counts as missing.
3. **Give only parts of one whole, in one unit.** Rows that count one thing twice make a circle that lies.
4. **Know what is not drawn.** A `null`, a zero and a number below zero are in the list and the table, and have no slice. A missing one says `missing`; give `missingLabel` in another language. A number below zero has no share and is not in the total, and the console says so in development: show such numbers with `BarChart`.
5. **Know what "Other" is.** With more than six rows, the five largest keep their slice and the rest are one, last, called "Other". A row of yours with that name (or with your `otherLabel`, in any capitals) goes in with the rest, however large it is: two entries never have one name. The tooltip names the five largest in it and counts the rest; the table names them all. To choose yourself what is folded, sum those rows up and give six rows or fewer.
6. **Know what the shares are of.** They are of what is shown: a person who hides a slice in the list sees the others fill the circle, and the total follows. The table says the shares of all. Shares are rounded so that they make 100, so two equal numbers may differ by one in the last place. Where a part would read 0 %, every share gets a decimal, up to two; below that it reads `<0.01%`, beside the 100.
7. **Keep the rows in an order that stays.** The slices go round from the top in the order you give them, and colours go by place: when one row is taken out, those after it change colour. With more than six rows, so do those after a row that comes into the five largest.
8. **Give `format` when a number has a unit or another language.** It writes every number but the shares, which are written the English way. An app that gives `format` for another language gives `formatShare` too: `formatShare={(share, places) => new Intl.NumberFormat("de", { style: "percent", minimumFractionDigits: places, maximumFractionDigits: places }).format(share)}`. `share` is a part of 1.
9. **Give `otherLabel`, `totalLabel` and `missingLabel`** in an app that is not in English.
10. **Keep names short.** A long one is cut in the list with "…"; the tooltip and the table have it whole.
11. **Use `loading` for the first load.** On a refresh leave the old numbers standing.
12. **Say why in `emptyLabel`** and what to do about it: "Nothing landed this week". It is for a `data` with no rows. Rows that are all zero are listed, with an empty circle.
13. **With `onSelect`, show the same detail somewhere a person can reach without it.** A slice does not look like a button, and a very thin one is hard to press: the keyboard reaches it.
14. **Set width on a container.** Do not give the chart a height by class; use `size`.

## Keyboard and screen reader

The circle is one stop for the Tab key. The list above it has one stop for each slice.

| Key | Does |
| --- | --- |
| Right, Down | The next slice |
| Left, Up | The slice before |
| Home, End | The first slice, the last |
| Enter, Space | `onSelect` for the slice |
| Escape | Closes the tooltip |

From right to left, Left and Right follow the reading direction. A hidden slice and one with nothing to draw are passed by.

A table of the same numbers is always in the page for a screen reader, with each share. What is hidden in the list stays in it.

## What this plug-in cannot promise

- **That the numbers are right,** or that they are parts of one whole.
- **That a newer Recharts draws the same.** Our tests hold for the proven versions, which `manifest.json` in the package names.
