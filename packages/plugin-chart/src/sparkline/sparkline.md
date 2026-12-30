# Sparkline

From the chart plug-in, `@8gn1/plugin-chart`, which a client installs beside `@8gn1/ui` with Recharts. Import from it:

```ts
import { Sparkline } from "@8gn1/plugin-chart";
```

In the app's `.css` file, after the theme: `@import "@8gn1/plugin-chart/styles.css";`. Without it the line may have no colour.

## Purpose

Shows the shape of a change, small, in a line of text, a table's cell or a card.

## Use when

- A number stands there already, and the way it got there helps: rising, falling, steady, jumping.
- Many rows of a table each have a history, and a person compares their shapes.
- A card says one number, and the last weeks stand under it.

## Do not use when

- A person must read the values, or compare them with a goal: use `LineChart`.
- Amounts stand side by side, or there are parts of one whole: use `BarChart` or `PieChart`.
- There are fewer than three numbers: write them.
- It is how far one task has come: use `Progress`.

## Options

<!-- options:start -->

### Sparkline

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `data` (required) | `readonly Row[]` |  | The rows: a list of plain objects. |
| `loading` | `boolean` | `false` | The numbers are on their way. |
| `emptyLabel` | `string` | `"No data"` | The words when `data` is empty. |
| `field` (required) | `keyof Row & string` |  | The name of the number in each row. |
| `label` (required) | `string` |  | Its name for a screen reader. It is not shown: write the words beside it. |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` | Its height, in the size of the text around it: `sm` and `md` stand in a line, `lg` is for a card. A class sets its width. |
| `format` | `(value: number) => string` |  | How a number is written in the table for a screen reader. Without it: with English commas. |
| `missingLabel` | `string` |  | The word in that table for a number that is not there. Without it: "missing". |
| `fromZero` | `boolean` | `false` | Start the scale at zero. Without it the scale fits the numbers, so that a small change is seen. |

<!-- options:end -->

- `data`: the rows, plain objects, in the order of time.
- `field`: the name of the number in each row. A value that is not a finite number is a missing one.
- `label`: its name for a screen reader. It is not shown, so write the words beside it yourself.
- `format`: how a number is written in the table for a screen reader.
- `size`: `sm` and `md` stand in a line of text. `lg` is for a card: it is three letters high.
- `fromZero`: the scale starts at zero. Without it the scale fits the numbers, so values near 1,000 do not draw a flat line.
- `loading`: a quiet line stands in its place.
- `emptyLabel`: the words when `data` has no rows.
- `missingLabel`: the word in the table for a number that is not there. Without it: "missing".

`Sparkline` takes no parts, has no tooltip and no `onSelect`, and writes no number.

## Samples

| Sample | Shows |
| --- | --- |
| `InText` | In a line of text: it takes the height of the words and wraps with them |
| `InTable` | In the cells of a table, beside the number it ends on |
| `InCard` | Large, and as wide as the card |
| `Shapes` | Gaps, a number alone, one number, equal ones, zeros, below zero, and a scale from zero |
| `Sizes` | The three sizes |
| `Waiting` | While it loads, and with no rows |
| `RightToLeft` | Time runs from the right |

## Rules

1. **Say what it is, and the number, in words beside it.** It has no axis: a person cannot read a value or see where the scale starts. A small change and a large one can look the same.
2. **Give a `label` that says what and over which time,** such as "Cargo landed, by week". In a table, name the row too: "North Quay, tonnes by week". It is all a screen reader has beside the numbers.
3. **Do not compare heights between two sparklines.** Each fits its own numbers. `fromZero` does not give them one scale either: it only puts zero inside each.
4. **A missing number is `null`, not 0.** It leaves a gap; a number with a gap on both sides is a dot. Where all numbers are missing nothing is drawn: say so in words beside it.
5. **Give it a short run.** A screen reader has every number, so give the last weeks or months and not thousands of readings. At its usual width, more than some forty numbers run together.
6. **Set its width with a class** (`w-24`, `w-full`), and its height with `size`. `w-full` gives it the width of its container.
7. **Do not put it in a button.** Of what stands in a button, a screen reader may say only the name: the numbers are lost. In a link, put the words of the link beside it, for `label` becomes part of the link's name.
8. **One colour.** It is the first chart colour. It says nothing about good or bad: say that in words, or with a `Badge`.

## Keyboard and screen reader

The keyboard does not stop at it, and a pointer opens nothing.

The drawing is not read. In its place a screen reader has a table with one column, named by `label`, with a cell for each row of `data`. It has no names for the rows.

## What this plug-in cannot promise

- **That the numbers are right,** or that they are in the order of time.
- **That a change you see is large.** The scale fits the numbers.
