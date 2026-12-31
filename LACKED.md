# What the component library lacked

Library: `@8gn1/ui` and `@8gn1/plugin-chart`, 0.2.0-rc.1.

## Needed, not found, built here

| Needed | What I built instead | Where |
| --- | --- | --- |
| Icons. The library has none of its own. | Four small SVG drawings for the four places. | `src/App.tsx` |
| Sorting in `Table`. It only displays. | A `Select` above the table: by name, fee highest first, fee lowest first. | `src/pages/Customers.tsx` |
| A list of a record's details (label and value pairs). `Field orientation="horizontal"` is for short labels in a narrow panel. | A `dl` in a `Card`. | `src/pages/CustomerPage.tsx` |
| A list of items, for contacts and for dated notes with an author. | Plain `ul` lists. | `src/pages/CustomerPage.tsx` |
| Number tiles as a component. It is a block, so there is nothing to import. | `Tiles`, written from the block's recipe. | `src/parts.tsx` |
| A label on `Checkbox`, and a settings row with words and a `Switch`. | A `label` around the checkbox, and a flex row for each switch. | `CustomerForm.tsx`, `SettingsPage.tsx` |
| An invalid look on `DateField`. It takes no `aria-invalid`. | Nothing: the error text shows under the field, but the box has no red edge. | `CustomerForm.tsx` |
| Guarding unsaved changes. `Shell` knows nothing about routes. | A small router on the address after `#`, which asks with `ConfirmDialog` before unsaved work is left. | `src/router.ts`, `src/App.tsx` |
| A page wrapper (bar, trail and body together). | `Page`. | `src/parts.tsx` |

## Limits met, with nothing built around them

- `Table` has no other layout for a phone: it scrolls sideways there.
- A horizontal `BarChart` at its largest size writes about 25 names. There are about 20 cities now. With more than 25, some names would be left off the drawing (the tooltip still has them).

## Rules broken on purpose

Each is marked with a comment in the code.

- `table.md`, rule 5: a long company name wraps in the customer list instead of staying on one line. Those rows are taller.
- `rules.md`, the page's name is not written twice: the customer's page shows the name in the bar and again in full beside the status, because the bar cuts long names off. A screen reader hears it twice.
