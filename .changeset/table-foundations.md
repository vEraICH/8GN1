---
"@8gn1/ui": minor
---

`Table` moves to the foundations: the corner dial, the type ladder and the text roles, and each part has its name on its element (`data-8gn1-table`, `data-8gn1-table-row`, and so on). A cell's colour is now written as a role, `role-default` or `role-subtle`; `text-foreground` and `text-foreground-2` still work for now.

Nothing was removed or renamed. Sizes are in pixels, at the default corner step; row heights are measured in the browser.

| What | Old | New |
|---|---|---|
| Frame corner | 8 | 7.5, and it follows the corner dial |
| Cell text | 13.125 on 18.75 | 13.125 on 20 |
| Column heading | 11.25 on 15, medium weight, muted | 11.25 on 16, `role-subtle` (normal weight) |
| Body row, compact | 41.75 | 43 |
| Body row, comfortable | 45.5 | 46.75 |
| Heading row, compact | 30 | 31 |
| Heading row, comfortable | 32.5 | 33.5 |
