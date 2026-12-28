# @8gn1/plugin-chart

Charts for 8GN1, standing on [Recharts](https://recharts.org). **Not published, and no chart is built yet.** It holds one part, `ChartEmpty`, which proves the package. The design is in [docs/design/0.2.0-chart-plugin.md](../../docs/design/0.2.0-chart-plugin.md).

## Use

A client installs the plug-in and Recharts beside `@8gn1/ui`, and loads its stylesheet after the theme, so that Tailwind finds its class names:

```css
@import "@8gn1/ui/styles/theme.css";
@import "@8gn1/plugin-chart/styles.css";
```

## Inside

| Path | What it is |
|---|---|
| `src/<name>/` | A component: its code, `<name>.md`, `<name>.samples.tsx`, its tests |
| `manifest.json`, `planted.tsx` | What the verifier is told, and the faults that prove it ([the format](../../docs/conventions/plugin-manifest.md)) |

## A second plug-in

Make `packages/plugin-<name>/` with the same files. The picture harness, the site, lint, `pnpm verify` and the `Check` workflow find it by the folder's name; none of them names a plug-in. In its samples, import the package by its name, `@8gn1/plugin-<name>`, as a client does: that is how the verifier knows the components are the plug-in's.
