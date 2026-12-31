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
- Who needs each number, by eye or by ear: use `LineChart` or `Table`. A sparkline tells a screen reader only the first, the last, the lowest and the highest.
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
| `format` | `(value: number) => string` |  | How a number is written in the sentence for a screen reader. Without it: with English commas. |
| `summary` | `(facts: { label: string; first: string; last: string; lowest: string; highest: string; count: number; missing: number }) => string` |  | Writes that sentence in another language, from its facts. Each number is text, written by `format`; the two counts are numbers. Without it the sentence is English. |
| `fromZero` | `boolean` | `false` | Start the scale at zero. Without it the scale fits the numbers, so that a small change is seen. |

<!-- options:end -->

- `data`: the rows, plain objects, in the order of time.
- `field`: the name of the number in each row. A value that is not a finite number is a missing one.
- `label`: its name for a screen reader. It is not shown, so write the words beside it yourself.
- `format`: how a number is written in the hidden sentence for a screen reader.
- `summary`: writes that sentence in another language. It is called with `label`; `first`, `last`, `lowest` and `highest`, as text written by `format`; and `count` (rows) and `missing`, as numbers, so that the app can choose its plural. Where it gives no words, only `label` is said.
- `size`: `sm` and `md` stand in a line of text. `lg` is for a card: it is three letters high.
- `fromZero`: the scale starts at zero. Without it the scale fits the numbers, so values near 1,000 do not draw a flat line.
- `loading`: a quiet line stands in its place.
- `emptyLabel`: the words when `data` has no rows. It is also said, not shown, where no row has a number.

`Sparkline` takes no parts, has no tooltip and no `onSelect`, and writes no number.

Where the nearest `dir` around it, or on it, is `rtl`, time runs from the right. `dir="auto"` is not followed: write `ltr` or `rtl`.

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
2. **Give a `label` that says what and over which time,** such as "Cargo landed, by week", with no full stop at its end. In a table, name the row too: "North Quay, tonnes by week". The hidden sentence begins with it.
3. **Do not compare heights between two sparklines.** Each fits its own numbers. `fromZero` does not give them one scale either: it only puts zero inside each.
4. **A missing number is `null`, not 0.** It leaves a gap; a number with a gap on both sides is a dot. Where all numbers are missing nothing is drawn: say so in words beside it.
5. **Give it a short run:** the last weeks or months, not thousands of readings. At its usual width, more than some forty numbers run together.
6. **Set its width with a class** (`w-24`, `w-full`), and its height with `size`. `w-full` gives it the width of its container.
7. **In a link or a button, put the words of the link or the button beside it.** The whole hidden sentence becomes part of its name, after those words.
8. **One colour.** It is the theme's accent, the brand's colour. On a fill of the accent, such as a primary `Button`, it cannot be seen: use another `variant`. It says nothing about good or bad: say that in words, or with a `Badge`.

## Keyboard and screen reader

The keyboard does not stop at it, and a pointer opens nothing.

The drawing is not read. In its place a screen reader has one hidden sentence. It is not copied with the words around it.

| The data | The sentence, without `summary` |
| --- | --- |
| Numbers | `Arrivals: from 12 to 31, lowest 9, highest 31.` All four are said also where they are the same |
| Some rows with no number | The same, then `2 of 12 are missing.` The first and the last are of the numbers there are |
| One number | `Arrivals: 12.` |
| No rows | `label`, then `emptyLabel`, which is also shown |
| Rows, none with a number | `label`, then `emptyLabel`. Nothing is shown |
| While it loads | `label` |

`summary` is not called in the last three.

## What this plug-in cannot promise

- **That the numbers are right,** or that they are in the order of time.
- **That a change you see is large.** The scale fits the numbers.
