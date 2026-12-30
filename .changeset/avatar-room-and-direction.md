---
"@8gn1/ui": patch
---

Three repairs of `Avatar`, `AvatarStack` and the bars of `Progress`: the letters in a stack can be read, an avatar keeps its size beside a long name, and from right to left the stack and the bars start at the right.

**What looks different**

| Where | Before | Now (compact / comfortable) |
|---|---|---|
| How far a disc lies on the one before it, `sm` | 5.6 / 6.6 px | 0: only the 2 px gap lies on it |
| `md` | 5.6 / 6.6 px | 1.9 / 2.2 px |
| `lg` | 5.6 / 6.6 px | 3.75 / 4.4 px |
| The count "+3" | Under the disc before it, so that `sm` read "3" | Over it, like every disc |
| A count too long for a disc, such as "+128" | Its number ran out of the disc | The disc is as wide as the number |

A pair with an M or a W, such as KM or WM, still loses part of a stroke under the next disc, less than before.

A stack is wider than before. One with three faces and a count is wider by 17 / 20 px in `sm`, 11 / 13 px in `md` and 6 / 7 px in `lg`.

**What changes without an error**

- A stack in a column of a fixed width may no longer fit. Give the column room, or lower `max`.
- A person's avatar no longer shrinks in a row. If a row of yours counted on that, give the avatar `className="shrink"`.
- From right to left, `Progress`, `Workload` and `LoadingBar` now run from the right, by the nearest `dir="rtl"` or `dir="ltr"`. **If you mirrored one yourself to get that, take your mirror away,** or it runs from the left again.

A test of yours still finds "+3" by its text. A saved copy of the markup will see the number in a `<bdi>` element.
