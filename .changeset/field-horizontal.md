---
"@8gn1/ui": minor
---

**Removed: `FieldRow`.** Use `Field orientation="horizontal"`. `Field`'s `htmlFor` is now optional, for a value that is plain text or a button.

| Was | Now |
| --- | --- |
| `<FieldRow label="Owner">…</FieldRow>` | `<Field label="Owner" orientation="horizontal">…</Field>` |
| plain text with `className="block px-2"` | plain text, no class |
