---
"@8gn1/ui": patch
---

The muted words of a table's row under the pointer read better: they turn a step stronger while the pointer is on the row. Before, they read at 4.3 to 1 in the light theme where the table lies on the page; the least is 4.5.

**What looks different:** only under the pointer. In a `TableRow`, and in the head's row, muted words (`role-subtle`, `text-muted`) take the colour of `--neutral-text`: `#4E5355` in light and `#B9BDBF` in dark. Nothing changes on a phone or at rest.

**What breaks without an error:** the row sets `--muted` while the pointer is on it. What you draw inside a row with `var(--muted)` changes with it, and a `--muted` of your own does not reach a hovered row.

The checker's message for a class on a table cell now says what a cell takes: alignment, a text role and `whitespace-nowrap`.
