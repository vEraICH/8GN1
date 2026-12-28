---
"@8gn1/ui": minor
---

`Skeleton`, `EmptyState` and `Collapse` move to the foundations. They and `Density` have their name on their element (`data-8gn1-skeleton`, `data-8gn1-empty-state`, `data-8gn1-collapse`, `data-8gn1-density`). Nothing was removed or renamed.

What changes on screen, in pixels at the default corner step, colours as light / dark:

| What | Old | New |
|---|---|---|
| `Skeleton` corner | 6 | 3.75, and it follows the corner dial |
| `EmptyState` title | 13.125 on 18.75, normal weight, `#4E5355` / `#B9BDBF` | 15 on 22, strong (semibold), `#1D1F20` / `#E4E6E7` |
| `EmptyState` hint | 11.25 on 15 | 13.125 on 20; the colour is the same |
| `EmptyState` icon colour, at 60% | `#4E5355` / `#B9BDBF` | lighter: `#676C6F` / `#8E9396` |
| `EmptyState` compact line | 11.25 on 15, `#8A9093` / `#6E7477` | 13.125 on 20, stronger: `#676C6F` / `#8E9396` |
| `EmptyState` compact line's corner, seen only if you give the line a background or a border | 6 | 3.75, and it follows the corner dial |
| Height of the compact line, compact region or no region | 45 | 50 |
| Height of the compact line, comfortable region | 50 | 55 |
| Height of the full form's content, with icon, hint and action, compact region or no region | 105.6 | 113.8 |
| Height of the full form's content, with icon, hint and action, comfortable region | 116.9 | 125.1 |

On a phone every `Density` region is comfortable, so the comfortable heights count there.
