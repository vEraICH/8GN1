# @8gn1/plugin-chart

Charts for [8GN1](https://github.com/vEraICH/8GN1), standing on [Recharts](https://recharts.org). A plug-in is a package of its own, installed beside `@8gn1/ui`, for work that stands on someone else's engine.

| Component | Purpose | Instructions |
|---|---|---|
| `BarChart`, with `Series` and `ReferenceLine` | Shows amounts side by side: grouped, stacked or sideways. | `dist/bar-chart/bar-chart.md` |
| `LineChart`, with `Series` and `ReferenceLine` | Shows how a number changes over time. | `dist/line-chart/line-chart.md` |
| `PieChart` | Shows the parts of one whole. | `dist/pie-chart/pie-chart.md` |
| `Sparkline` | Shows the shape of a change, small, in a line of text, a table's cell or a card. | `dist/sparkline/sparkline.md` |

**For agents:** read a component's instruction file before you use it. The paths are inside this package.

## Install

```sh
npm install @8gn1/plugin-chart recharts@~3.11.3
```

It needs `@8gn1/ui` 0.2.0. On an older one, run `npm install @8gn1/ui@latest` first, or npm refuses this package. In your CSS, load its stylesheet after the theme, so that Tailwind finds its class names:

```css
@import "@8gn1/ui/styles/theme.css";
@import "@8gn1/plugin-chart/styles.css";
```

## Use

```tsx
import { BarChart, Series } from "@8gn1/plugin-chart";

<BarChart data={months} x="month" label="Containers, by month">
  <Series field="landed" label="Landed" />
  <Series field="sent" label="Sent" />
</BarChart>
```

## Inside

| Path | What it is |
|---|---|
| `src/<name>/` in the repository | A component: its code, `<name>.md`, `<name>.samples.tsx`, its tests |
| `src/*.tsx` in the repository | What the kinds of chart share: the frame, the drawing, the tooltip, the keyboard |
| `manifest.json`, `planted.tsx` | What the verifier is told, and the faults that prove it ([the format](https://github.com/vEraICH/8GN1/blob/develop/docs/conventions/plugin-manifest.md)) |

The design is in [docs/design/0.2.0-chart-plugin.md](https://github.com/vEraICH/8GN1/blob/develop/docs/design/0.2.0-chart-plugin.md).

## A second plug-in

Make `packages/plugin-<name>/` with the same files. The picture harness, the site, lint, `pnpm verify` and the `Check` workflow find it by the folder's name; none of them names a plug-in. In its samples, import the package by its name, `@8gn1/plugin-<name>`, as a client does: that is how the verifier knows the components are the plug-in's.
