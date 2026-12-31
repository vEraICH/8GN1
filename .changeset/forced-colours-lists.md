---
"@8gn1/ui": patch
"@8gn1/plugin-markdown": patch
---

With forced colours (Windows' contrast themes) a person sees where the keyboard is in a list, that something is loading and that a field is not valid.

**What looks different, only with forced colours**

| Where | Before | Now |
|---|---|---|
| `Combobox` and `PeoplePicker`, the item the keyboard or the pointer is on | Like every other item | The system's colours for a chosen thing |
| `Combobox`, a disabled item | Faded | The system's grey, not faded. Chosen and disabled has an edge of 2 px too |
| `MarkdownEditor`, the slash list, the block the keyboard is on | Like every other block | The system's colours for a chosen thing |
| `Skeleton` | Nothing was drawn | A dashed outline |
| An invalid `Input`, `Textarea`, `Select`, `NumberInput`, `DateField`, `Combobox` or `PeoplePicker` | Like a valid one | An edge of 2 px. A `Textarea` is 2 px higher, and a `Select` without a width 2 px wider |
| A disabled `Input`, `Textarea`, `Select`, `NumberInput`, `Combobox` or `PeoplePicker` | Faded | The system's grey, not faded |
| Something chosen that says `aria-disabled="true"` and is not busy, such as a pressed `Button` or the MD tool where Rich cannot be had | The colours of a chosen thing, as if it could be used | No fill, grey words, an edge of 2 px in grey. With the keyboard on it, a ring in the text's colour too |

**Without forced colours nothing looks or works differently.** You add nothing.

**What breaks without an error:** a `forced-colors:` colour or edge of your own on these parts does nothing any more, since ours wins. If you gave `forced-chosen` to a part of your own that is only `aria-disabled`, it now looks disabled.
