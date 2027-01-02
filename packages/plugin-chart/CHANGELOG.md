# @8gn1/plugin-chart

## 0.1.0

### Minor Changes

- The first version of `@8gn1/plugin-chart`, charts that stand on Recharts. It needs `@8gn1/ui` 0.2.0 and `recharts@~3.11.3`; load `@8gn1/plugin-chart/styles.css` after the theme.
  
  - `BarChart`, with `Series` and `ReferenceLine`: grouped, stacked or sideways. It is not the `BarChart` that left `@8gn1/ui`, and its options are others.
  - `LineChart`: change over time.
  - `PieChart`: the parts of one whole, as a circle or a ring.
  - `Sparkline`: the shape of a change, small.
  
  Each has a table or a sentence of its numbers for a screen reader. The words they say are options, in English by default. A chart of one series is drawn in your brand's colour; two or more take the six chart colours.

### Patch Changes

- Updated dependencies
  - @8gn1/ui@0.2.0
