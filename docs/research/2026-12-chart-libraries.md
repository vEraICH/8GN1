# Chart libraries: the landscape

Research for the first chart plug-in ([decision 7](../decisions/0007-native-and-plug-in.md), issue #261). Read on 27 December 2026 from npm and from each library's own repository. It describes the field; it decides nothing.

## Why

The charts 8GN1 inherited were written for one product's needs and left in 0.2.0. 8GN1 will not write a chart engine. A chart is a plug-in: it stands on a third party, in a package of its own, with an outside that obeys our rules.

## Twenty libraries, by use

| Library | Package | Kind | Licence | Draws with | Version | Released | Downloads in a week |
|---|---|---|---|---|---|---|---|
| Recharts | `recharts` | React components | MIT | SVG | 3.11.3 | 2026-11-29 | 69,078,356 |
| D3 | `d3` | Drawing kit | ISC | SVG, canvas | 7.9.2 | 2026-11-03 | 34,762,374 |
| Chart.js | `chart.js` | Engine | MIT | canvas | 4.6.4 | 2026-12-24 | 16,070,257 |
| visx | `@visx/shape` | Drawing kit | MIT | SVG | 4.0.0 | 2026-06-11 | 12,532,510 |
| ECharts | `echarts` | Engine | Apache 2.0 | canvas, SVG | 6.1.0 | 2026-05-19 | 11,610,240 |
| Highcharts | `highcharts` | Engine | paid for a business | SVG | 13.1.1 | 2026-09-20 | 2,594,202 |
| ApexCharts | `apexcharts` | Engine | free only under 2 million dollars of revenue | SVG | 8.10.2 | 2026-12-26 | 2,546,837 |
| Vega-Lite | `vega-lite` | Grammar | BSD | SVG, canvas | 6.5.0 | 2026-10-08 | 2,377,939 |
| Lightweight Charts | `lightweight-charts` | Engine, finance | Apache 2.0 | canvas | 5.4.0 | 2026-12-09 | 1,941,321 |
| Nivo | `@nivo/core` | React components | MIT | SVG, canvas | 0.99.0 | 2025-05-23 | 1,639,854 |
| MUI X Charts | `@mui/x-charts` | React components | MIT, with a paid part | SVG | 9.20.0 | 2026-12-18 | 1,539,009 |
| Observable Plot | `@observablehq/plot` | Grammar | ISC | SVG | 0.6.19 | 2026-11-05 | 1,342,832 |
| uPlot | `uplot` | Engine, time series | MIT | canvas | 1.6.32 | 2025-03-14 | 1,236,742 |
| Plotly | `plotly.js` | Engine, science | MIT | SVG, WebGL | 4.4.0 | 2026-12-22 | 870,244 |
| Victory | `victory` | React components | MIT | SVG | 38.2.1 | 2026-12-17 | 558,933 |
| G2 (AntV) | `@antv/g2` | Grammar | MIT | canvas | 5.4.9 | 2026-12-01 | 492,523 |
| amCharts | `@amcharts/amcharts5` | Engine | paid for a business | canvas | 5.26.0 | 2026-12-23 | 491,611 |
| Unovis | `@unovis/ts` | Components | Apache 2.0 | SVG | 1.9.0 | 2026-12-18 | 474,173 |
| Tremor | `@tremor/react` | On Recharts | Apache 2.0 | SVG | 3.18.7 | 2025-01-13 | 423,131 |
| Carbon Charts | `@carbon/charts-react` | Components | Apache 2.0 | SVG | 1.27.28 | 2026-12-07 | 105,553 |

D3 and visx are high because other libraries are built on them. Among libraries that draw finished charts, Recharts is used about four times as much as the next.

## Four kinds

1. **Drawing kits:** D3, visx. Scales, shapes and axes; every chart is built by hand.
2. **React components:** Recharts, Nivo, Victory, MUI X Charts. A chart is composed from parts. SVG, so a page's colours and fonts reach it.
3. **Engines:** Chart.js, ECharts, Highcharts, ApexCharts, Plotly, amCharts, uPlot, Lightweight Charts. A settings object, mostly drawn on a canvas, with a thin wrapper for React. Fast with much data; the most kinds of chart.
4. **Grammars:** Vega-Lite, Observable Plot, G2. Marks and encodings. Common in analysis, rare in product screens.

## Not candidates, for reasons that are not about quality

- **Highcharts, amCharts:** a business pays for a licence.
- **ApexCharts:** its licence is free only for organisations under two million dollars a year, and not inside a product given to customers.
- **Tremor:** no release since January 2025. **Nivo:** none since May 2025.
- **Plotly, uPlot, Lightweight Charts:** made for science, time series and finance.
- **D3, visx:** taking a drawing kit means writing the charts ourselves.

An MIT design system cannot pass a paid or limited licence on to its clients.

## What design systems stand on

| Design system | Charts on |
|---|---|
| shadcn/ui | Recharts |
| Mantine | Recharts |
| Chakra UI | Recharts |
| Tremor | Recharts |
| Kumo | ECharts |
| Material UI | its own (MUI X Charts, part of it paid) |
| Ant Design | its own (AntV G2) |
| Carbon | its own, on D3 |

Read from each one's package files.

## Kinds of chart, counted over fourteen libraries

The fourteen: Recharts, Chart.js, ECharts, Nivo, Victory, visx, ApexCharts, MUI X Charts (its free part), Unovis, Observable Plot, Plotly, Highcharts, G2, Carbon Charts.

| Kind | Of 14 |
|---|---|
| Line | 14 |
| Area | 14 |
| Bar: grouped, stacked, sideways | 14 |
| Scatter and bubble | 14 |
| Pie and donut | 13 |
| Bar and line together | 13 |
| Radar | 11 |
| Gauge and radial bar | 10 |
| Heat map | 10 |
| Tree map | 10 |
| Box plot | 10 |
| Sankey | 9 |
| Map | 8 |
| Sunburst | 7 |
| Funnel | 6 |
| Candlestick | 5 |

## Behaviour, counted the same way

| What a chart can do | Of 14 |
|---|---|
| Tooltip on hover or touch | 14 |
| Axes, grid, legend | 14 |
| Fits its container | 14 |
| Click and hover events | 14 |
| Reference line or band | 12 |
| Legend switches a series off | 12 |
| Movement when data changes | 12 |
| Zoom or brush a range | 10 |
| Crosshair across series | 10 |
| A keyboard reaches the points | about 4 |
| A table or text for a screen reader | about 4 |

The weak spot of the field is the last two rows. A chart on a canvas is one picture to a screen reader unless the library adds words.

## How sure this is

- Downloads, versions, dates and licences are npm's and the repositories' own, read on the day.
- Kinds of chart are read from each library's folders and from what is known of it. No library was run.
- The counts of behaviour are less sure than the counts of kinds, and the two on reaching a chart without sight are the least sure.
- Unpacked size on npm is not what a page loads, so it is left out here.

## What it shows

1. **A first set every library draws:** line, area, bar, scatter, pie or donut, bar with line; with tooltip, legend, axes, a reference line, and fitting the container.
2. **A second set most draw:** radar, gauge, heat map, tree map, box plot, zooming into a range.
3. **Two candidates remain** once licences, age and purpose are counted: Recharts (React parts, SVG, MIT, the most used, chosen by four design systems) and ECharts (the most kinds, fast with much data, Apache 2.0, a settings object).
4. **The outside matters as much as the engine.** A plug-in's outside is ours: the kinds, the options, the colours, and the words for a person who cannot see the chart. A second plug-in on another engine could stand behind the same outside later.
