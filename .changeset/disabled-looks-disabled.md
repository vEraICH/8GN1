---
"@8gn1/ui": patch
---

A disabled tab now looks disabled. With forced colours (Windows' contrast themes), what is disabled is grey in the system's own colour, and no longer faded.

**What looks different**

| Where | Before | Now |
|---|---|---|
| `Tabs`, a disabled tab | Like every other tab | As a disabled segment of `SegmentedControl`: muted words, 60 % opacity, the "not allowed" pointer. A selected tab that is disabled is muted and faded too, and keeps its line. Nothing changes its size |

**And only with forced colours**

| Where | Before | Now |
|---|---|---|
| `Tabs`, a disabled tab | Like every other tab | Words in the system's colour for disabled (`GrayText`), not faded |
| `SegmentedControl`, a disabled segment | Faded | `GrayText`, not faded |
| `Pagination`, "Previous" at the first page and "Next" at the last | Faded | `GrayText`, not faded |
| A selected tab, a chosen segment or the current page that is disabled | The colours of a chosen thing | No fill, words in `GrayText`, an edge of 2 px in `GrayText` |

What you put inside one of these, such as a count or an icon drawn in `currentColor`, is grey with it.

A `<fieldset disabled>` around any of the three does the same as `disabled` on each button.

**What breaks without an error**

- If you marked a disabled tab yourself, with a class of your own, both looks now apply. Look at it again.
- `forced-chosen`, on an element of your own that is `:disabled`, no longer fills it: it draws the 2 px edge. Write `disabled:forced-off` beside it for the grey words.

**A new class** for your own parts: `forced-off`, written behind the state (`disabled:forced-off`, `aria-disabled:forced-off`). It does nothing without forced colours, and `cn()` knows it. Do not write `aria-disabled:forced-off` beside `forced-chosen`: what is only `aria-disabled` keeps the fill of a chosen thing, and grey words on it cannot be read.
