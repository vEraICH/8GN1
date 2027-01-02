# Every component at phone width: the last run

1 January 2027. Task #689. The code at `cdcb20f`, beside `3930b28`, the code the sorted list of the [proof](2026-12-drawn-verifier-proof.md) stands on.

## Result

**One fault stopped a person, and it is repaired. It was not one of the verifier's lines.** On a phone with less motion asked for (a setting of iOS and Android), a row of `Tabs` too wide for the screen took the whole page away: React stopped with "Maximum update depth exceeded". It happened at the usual text size too. It came with the scrolling row of #616, which is not published, so no client has met it. It is on both commits. The run showed it as a walk that stopped at large text, not as a report.

**Why:** with less motion our theme gives every element a transition of 0.01 ms, of every property. The row started to scroll, read its tabs' sizes at once, got the old ones, stopped scrolling, and so on without end. A client's own transition on the tabs did the same, with less motion and with motion. Before the row takes an answer that differs from what it does now, it now brings the running transitions in it to their end and measures again.

**A client's styles led into the same loop in other ways,** found while it was reviewed: stretched tabs (`flex-1`), and the list made a grid. Any style that makes a row fit only while it scrolls can do it. So it is closed at the root: a row that has started to scroll stops only when it fits and its width, words or tab sizes have changed since. A row that scrolls is also one row, each tab at least as wide as its words. The tests are in `narrow-rows.spec.ts`.

**The lines** (phone, and phone with text twice as large): 260 before, 267 after, 7 new, none gone. **The 7 new ones are meant:** 3 links in `link/inOwnList` and 4 in `table/rows` take a press as high as their words, as `link.md` says. Both samples were changed since `3930b28`.

## Every component

"Fine" means: no open true report from this run or from the sorted list. A fine component can still have reports that were judged false or meant.

| Component | Here |
|---|---|
| `Tabs` | repaired (#689) |
| `Combobox` | left for 0.2.x: #739 |
| `PeoplePicker` | left for 0.2.x: #739, #614 |
| `Toast`, `Toaster` | left for 0.2.x: #739 |
| `BarChart`, `LineChart`, `PieChart` (legends) | left for 0.2.x: #739 |
| A `Checkbox` with its words (seen in the `Popover` sample) | left for 0.2.x: #739 |
| `SegmentedControl` | left for 0.2.x: #739 (`lg`), #614 (sideways) |
| Markdown editor | left for 0.2.x: #739, #614, #691 |
| `Shell`, `Dialog` | left for 0.2.x: #614 |
| `AvatarStack`, `Button`, `EmptyState`, `Input`, `Pagination` (a sample goes sideways) | left for 0.2.x: #614 |
| `Avatar`, `Badge`, `Banner`, `Breadcrumbs`, `Card`, `Collapse`, `ConfirmDialog`, `DateField`, `Density`, `DropdownMenu`, `HoverCard`, `Link`, Markdown, `NumberInput`, `Progress`, `RadioGroup`, `Skeleton`, `Sparkline`, `Spinner`, `Switch`, `Table`, `Tooltip` | fine |

## How the run was made

`draw.mjs --only <component>`, one component at a time, on both commits. Both used the verifier of `cdcb20f`: its `drawn` folder, its table and its binary were copied over the old tree, so only the components and their samples differ. All four cameras were walked, because some promises compare widths; only the lines of `phone` and `large-text` are counted. Two lines are the same when all but their numbers is the same. `Tabs` gave no lines at large text on either commit, because its page was gone; with the repair it gives none at any camera. Node 22, Chromium.

## What such a run cannot see

- **A page that dies is not a line.** It stands under "Problems", below the reports. Read that part first.
- Only what a sample shows, and what the walk opens. A component in a client's own layout is not seen.
- Chromium only. No Safari, no Firefox, no real phone, no finger.
- It does not swipe, type, or wait for data. It cannot tell a thing that is meant from a fault.
- Less motion is how it always looks. A page with motion is not walked.
