# ChartEmpty

## Purpose

A chart with nothing to show: its name, and the words that say there is no data.

This is the first part of the chart plug-in, made to prove the package. The charts themselves are not built yet.

## Use when

- A chart's place is on the screen and there is no row to draw.

## Do not use when

- A whole page or list has nothing in it: use `EmptyState` from `@8gn1/ui`.
- The data is still on its way: that is not the same as none.

## Options

<!-- options:start -->

### ChartEmpty

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The chart's name, shown as its title. |
| `description` | `string` |  | A line under the title: the unit, the period. |
| `emptyLabel` | `string` | `"No data"` | The words said when there is nothing to draw. |

<!-- options:end -->

## Samples

| Sample | Shows |
|---|---|
| `Default` | A name and the default words |
| `Words` | A description and words of its own |

## Rules

1. Give it the name the chart would have had.
2. Say why there is nothing, when the screen knows.
3. It takes the width it is given. Do not set a height on it.
