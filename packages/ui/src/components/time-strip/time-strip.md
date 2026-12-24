# TimeStrip

## Purpose

A thin bar showing time recorded on a piece of work, split into time spent by agents and time added by people, against an estimate.

## Use when

- A work item or a summary shows how much time has gone into something, who it came from, and how that compares with the estimate.

## Do not use when

- You are showing load against a capacity that turns amber and red. Use `Workload`.
- You are showing progress towards finishing. Use `Progress`. Time spent is not progress.
- The parts are anything other than agent time and people's time. The strip has exactly these two tones.

## Options

<!-- options:start -->

### TimeStrip

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `segments` (required) | `readonly TimeStripSegment[]` |  |  |
| `marker` | `number` |  | Where the estimate sits on the same scale, or null/undefined when there is none. |
| `label` (required) | `string` |  | The numbers in words: the strip is an image to assistive technology, so this must say what is drawn. |

<!-- options:end -->

What each option does:

- `segments`: the parts, in the order drawn. Each has a `key`, a `label`, a `value` and a `tone`: `agent` (the brand colour) or `person` (the review colour). Values are in any one unit, usually minutes; only their proportions are drawn. A part with no time is not drawn.
- `marker`: where the estimate is, in the same unit. A dark line is drawn there. Leave it out, or pass `null`, when there is no estimate.
- `label`: the numbers in words. Required.

The strip is as long as the larger of the time recorded and the estimate. So under the estimate the line is at the end and the strip is part empty; over it the strip is full and the line sits inside.

## Samples

| Sample | Shows |
| --- | --- |
| `underEstimate` | Time recorded is less than the estimate |
| `overEstimate` | Time recorded is more than the estimate |
| `noEstimate` | No estimate, so no line |
| `empty` | Nothing recorded, with and without an estimate |
| `withNumbers` | The strip with its numbers and a key in text |

## Rules

1. **Write `label` as the full reading, with numbers:** "4 hours recorded of a 6 hour estimate: 3 hours by agents, 1 hour by people". It is all a screen reader gets.
2. **Show the same numbers in text beside the strip,** as the `withNumbers` sample does. The strip has no scale and no figures of its own.
3. **Use one unit for every value and the marker.**
4. **`agent` is for time worked by AI agents and `person` for time people added.** Do not swap the tones or use them for other splits.
5. **If being over the estimate matters on your screen, say so in words.** The strip does not turn red.
6. **Do not change its height or colours.** Width is yours to set. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
