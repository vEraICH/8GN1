---
"@8gn1/ui": minor
---

**Removed: `InlineDate`.** Use `DateField`. The framed look is now the default. `keepOpenWhileEditing` keeps its name.

| Was | Now |
| --- | --- |
| `<InlineDate … />` | `<DateField inline … />` (add `size="sm"` in a panel of details) |
| `<InlineDate boxed … />` | `<DateField … />` |
| `onCommit` | `onValueChange` |
| | `size`: `xs`, `sm`, `md`, `lg` |
