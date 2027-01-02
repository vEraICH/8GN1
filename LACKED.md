# What the component library lacked, and what was built instead

Versions: `@8gn1/ui` and the chart plug-in, 0.2.0-rc.2.

## Missing, so built here

| Needed | What the library has | What was built |
| --- | --- | --- |
| Icons for the four places | The shell asks for icons and ships none | Four small SVGs in `src/App.tsx` |
| Asking before unsaved changes are lost, including on Back | `ConfirmDialog` for the question only | A hash router with a leave guard, `src/router.ts` |
| A list of details (term and value) to read a record | `Field orientation="horizontal"` is for a narrow panel of values that can be changed | `Detail` in `src/parts.tsx`, on `dl`, used in the Contract card |
| A list of dated notes with their authors | Nothing | A plain list in `src/pages/Customer.tsx` |
| A checkbox with its words beside it | `Checkbox` is the box alone, and `Field` puts its label above | A `label` around `Checkbox` |
| A setting's row: words on one side, switch on the other | `Switch` alone. The settings block is for a screen's own menu | A list of rows in `src/pages/Settings.tsx` |
| Sorting a table by a column | `Table` only displays | A "Sort by" `Select` above the table |

## Given as a recipe, so written by hand

These are not gaps in the same sense: the library says how to write them, but there is nothing to import.

- **Number tiles** (`src/parts.tsx`), used on Reports and on a customer.
- **Choose and confirm** (`src/pages/Plans.tsx`), for changing the plan.
- **A status in a table row**, a dot with a word (`src/pages/Customers.tsx`).

## Smaller things

- The page title in the shell's bar is cut when a company name is long, so a customer's page writes the full name again as a heading.
- The horizontal bar chart writes at most 25 names at its largest size. The customers are in about 20 cities today. Beyond 25, some names are left to the tooltip and the screen reader's table.
