---
"@8gn1/ui": patch
---

With forced colours (Windows' contrast themes) a `Switch` can be seen, the current place in the `Shell` can be told apart, and a `Tooltip` has an edge.

**What looks different, only with forced colours**

| Where | Before | Now |
|---|---|---|
| `Switch` | Nothing: an empty place beside its label | The track and the thumb as lines of 1 px. With the focus on it, a ring of 2 px stands 2 px clear of the track |
| `Shell`, the current place in a list | Like every other place | A bar of 4 px at its start |
| `Shell`, the current place in the row of the top frame | Like every other place | A bar of 4 px under it |
| `Shell`, a section that holds the current place out of sight | Like every other section | The same bar on its button |
| `Tooltip` | Words on the page with no edge | A line of 1 px just inside its box |

**Without forced colours nothing looks or works differently.** You add nothing. If you mark these yourself in your own stylesheet, you now have two marks.
