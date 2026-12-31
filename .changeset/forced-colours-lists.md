---
"@8gn1/ui": patch
"@8gn1/plugin-markdown": patch
---

With forced colours (Windows' contrast themes) a person sees where the keyboard is in a list, that something is loading and that a field is not valid.

**What looks different, only with forced colours**

| Where | What you see |
|---|---|
| `Skeleton` | A dashed outline. In 0.1.1 nothing was drawn |
| An invalid `Input`, `Textarea` or `Select` | An edge of 2 px. In 0.1.1 it looked like a valid one. A `Textarea` is 2 px higher than a valid one, and a `Select` without a width 2 px wider |
| A disabled `Input`, `Textarea` or `Select` | The system's grey, not faded |
| `PeoplePicker`, `Combobox`, `NumberInput`, `DateField` | Invalid has an edge of 2 px. Disabled is in the system's grey (a `DateField` cannot be disabled) |
| The list of a `Combobox` or `PeoplePicker` | The item the keyboard or the pointer is on has the system's colours for a chosen thing. A disabled item is grey, and chosen and disabled has an edge too |
| The slash list of the Markdown editor | The block the keyboard is on has the system's colours for a chosen thing |
| A `pressed` `Button` with `aria-disabled="true"`, and not `loading` | It looks disabled: no fill, grey words, an edge of 2 px. With the keyboard on it, a ring in the text's colour too |

**Without forced colours nothing looks or works differently.** You add nothing.

**What breaks without an error:** where one of these looks is drawn, a `forced-colors:` colour, edge or outline of your own on the same part does nothing any more, since ours wins.
