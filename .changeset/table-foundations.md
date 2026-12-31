---
"@8gn1/ui": minor
---

`Table` moves to the foundations: the corner dial, the type ladder and the text roles, and each part has its name on its element (`data-8gn1-table`, `data-8gn1-table-row`, and so on). A cell's colour is now written as a role: `role-default`, `role-subtle` for supporting values, `role-strong` for a total. `text-foreground` still works; `text-foreground-2` is gone with the second grey.

Two things to look for after upgrading. Supporting cells that move to `role-subtle` become lighter: `#4E5355` to `#676C6F` in light, `#B9BDBF` to `#8E9396` in dark. A `TableHead` that is given a colour class, such as `text-foreground`, now turns bold: give it a role instead.

Nothing was removed or renamed. Sizes are in pixels, at the default corner step; row heights are measured in the browser.

| What | Old | New |
|---|---|---|
| Frame corner | 8 | 7.5, and it follows the corner dial |
| Cell text | 13.125 on 18.75 | 15 on 22 |
| Column heading | 11.25 on 15, medium weight, muted | 13.125 on 20, `role-subtle` (normal weight) |
| Body row, compact | 41.75 | 45 |
| Body row, comfortable | 45.5 | 48.75 |
| Heading row, compact | 30 | 35 |
| Heading row, comfortable | 32.5 | 37.5 |

Cells are larger, so a wide table scrolls further on a phone.
