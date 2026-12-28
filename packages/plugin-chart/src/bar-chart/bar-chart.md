# BarChart

<!-- options:start -->

### BarChart

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `stacked` | `boolean` |  | Put the bars of one row on top of each other, to show the whole. |
| `orientation` | `'vertical' \| 'horizontal'` | `"vertical"` | `vertical` bars stand on a line. `horizontal` ones run sideways, for long names. |
| `x` (required) | `keyof Row & string` |  | The name of the value in each row that says what the row is: the month, the place. It is written as it is. |
| `children` (required) | `React.ReactNode` |  | What is drawn: `Series`, and `ReferenceLine`. |
| `data` (required) | `readonly Row[]` |  | The rows: a list of plain objects. |
| `label` (required) | `string` |  | The chart's name. Shown as its title, and always its name for a screen reader. |
| `hideTitle` | `boolean` |  | Do not show the name, where a title beside the chart says it already. |
| `description` | `string` |  | A line under the title: the unit, the period. |
| `format` | `(value: number) => string` |  | The app's one way to write a number. Without it a number is written with English commas. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | Its height. It always takes the width it is given. |
| `loading` | `boolean` |  | The numbers are on their way. |
| `emptyLabel` | `string` |  | The words when `data` is empty. |
| `onSelect` | `(point: ChartPoint<Row>) => void` |  | Called with the point a person presses, or chooses with the keyboard. |

<!-- options:end -->
