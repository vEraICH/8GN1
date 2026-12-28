---
"@8gn1/ui": minor
---

`Card` moves to the foundations. It has a border and no shadow, takes the corner dial, and its words take the type ladder and the text roles. Each part has its name on its element (`data-8gn1-card`, `data-8gn1-card-header`, and so on).

| What | Old | New |
|---|---|---|
| `Card` shadow | a faint shadow | none |
| `Card` corner | 8px | the middle corner of the dial |
| `CardTitle` | `text-sm`, semibold | `text-title`, `role-strong` |
| `CardDescription` | `text-sm`, muted | `text-small`, `role-subtle` |
