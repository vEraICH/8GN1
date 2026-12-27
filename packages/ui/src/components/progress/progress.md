# Progress

## Purpose

Three bars: how far a task has got (`Progress`), that something is loading (`LoadingBar`), and how full a capacity is (`Workload`).

## Use when

- A task has a known amount done and left: an upload, steps in a set-up. Use `Progress`.
- Something is loading and the amount left is not known. Use `LoadingBar`, usually across the top of the area that is loading.
- You are showing load against a limit that can be exceeded: hours against a week, items against a quota. Use `Workload`.

## Do not use when

- The wait is short and the layout is known. Use `Skeleton`, alone or under a `LoadingBar`.
- The whole app is starting. Use `Splash`.
- A button's own action is running. Disable the button and change its label.
- You are showing a share of a whole that cannot be exceeded and is not progress. A number is usually clearer.

## Options

<!-- options:start -->

### LoadingBar

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `className` | `string` |  |  |
| `label` | `string` | `"Loading"` |  |

### Workload

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `percent` (required) | `number` |  | load / capacity × 100. |
| `warnThreshold` | `number` | `90` | Fill turns amber at/above this % (default 90); red above 100. |
| `scale` | `number` | `1.6` | Track spans 0 → `scale` × capacity, so an over-capacity fill visibly spills past the capacity marker instead of being capped at it. |
| `subdued` | `boolean` |  | Secondary reading of the same capacity — thinner track, dimmed fill (the next-cycle bar under the current one). Keeps the same tones and the same capacity marker, so the two bars are read against one scale; only the visual weight differs. |

### Progress

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `number` |  |  |
| `asChild` | `boolean` |  |  |
| `getValueLabel` | `(value: number, max: number) => string` |  |  |
| `max` | `number` |  |  |

<!-- options:end -->

What each one does:

- `Progress`: `value` is 0 to 100. Numbers outside that are drawn as 0 or 100.
- `LoadingBar`: `label` is what a screen reader announces, "Loading" by default. The track is see-through so the bar can sit on an edge; pass a background such as `bg-surface-2` in `className` for a visible track.
- `Workload`: `percent` is load divided by capacity, times 100. The fill is green below `warnThreshold` (90 by default), amber from there to 100, and red above 100. The track runs to `scale` times capacity (1.6 by default), and a line marks capacity, so a fill past the line reads as over. `subdued` draws a thinner, dimmer bar for a second reading under the first.
- `capacityTone(percent, warnThreshold)` returns `"ok"`, `"warn"` or `"over"` by the same thresholds, so a number shown beside a `Workload` can use the same colour.

## Samples

| Sample | Shows |
| --- | --- |
| `progress` | `Progress` at 0, 40 and 100 |
| `loadingBar` | `LoadingBar`, without and with a visible track |
| `workload` | `Workload` under, near and over capacity |
| `workloadSubdued` | A quieter second bar under the first |
| `workloadTuned` | A different warning threshold and a longer track |

## Rules

1. **Every bar has a name for a screen reader.** `Progress` has none of its own: always give it `aria-label`. `LoadingBar` names itself "Loading". That is enough for one bar that stands for the whole screen. When it stands for a part of the screen, or when more than one thing can load, give it a `label` that says what, such as "Loading tasks". `Workload` is only a drawing: give it `role="img"` and an `aria-label`, or show the number beside it.
2. **Use `Progress` only when you know the amount.** A bar that sits at a guessed 90% is worse than a `LoadingBar`.
3. **Show the number next to a `Workload`.** Colour alone does not tell everyone the bar is over. Use `capacityTone` so the number and the bar agree.
4. **Keep `scale` the same for every `Workload` in a list,** so the capacity lines sit one above another and the bars can be compared.
5. **Do not change a bar's height or colours with `className`.** Width, and the `LoadingBar` track, are the exceptions. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
