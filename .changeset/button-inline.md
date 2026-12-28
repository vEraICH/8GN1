---
"@8gn1/ui": minor
---

**Removed: `InlineValue` and `INLINE_VALUE`.** Use `Button variant="inline"`. Its words line up with plain text in the same column, so plain text beside it needs no class.

| Was | Now |
| --- | --- |
| `<InlineValue>…</InlineValue>` in a panel of details | `<Button variant="inline" size="sm">…</Button>` |
| `INLINE_VALUE` | `buttonVariants({ variant: "inline" })` |
