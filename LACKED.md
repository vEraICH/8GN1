# What the component library lacked

What the Larkfield tasks app needed from `@8gn1/ui` and its plug-ins, did not find, and built itself.

## Built by hand

| Needed | What I built | Where |
| --- | --- | --- |
| A panel for one record **beside** its list, taking the screen on a phone. `Dialog size="lg"` covers the list, and nothing else does this. | A two-column layout inside a `Card`: side by side from 1024 pixels, the task alone below that, with "Back to list". | `src/Split.tsx`, `src/TaskPanel.tsx` |
| Moving focus and scroll when a panel opens and closes, and when the place changes. `Shell` leaves this to the app. | A hook that starts a page or task at its top and returns the list to where it was. | `src/App.tsx` |
| A router, or help with addresses. | A small reader of the part after `#`. | `src/route.ts` |
| A list of rows, each with a title, a line of details and an action (My work, late tasks). | `ul` and `li` in a `Card`, with dividers. | `src/pages/MyWork.tsx`, `src/pages/Project.tsx` |
| A list of people with a number each. `Workload` is about load against a capacity, which we do not have. | `Avatar`, name and count in a `ul`. | `src/pages/Project.tsx` |
| A thread of comments: who, when, what, and a box to add one. | A list with `Avatar` and text, and a form with `Textarea` and `Button`. | `src/TaskPanel.tsx` |
| A status dot with a word. `table.md` shows the markup but there is no component. | `Dot`, used for priority and stage. | `src/parts.tsx` |
| Grouped rows in a `Table`. | An extra row with a heading across all columns, before each project's tasks. | `src/pages/Tasks.tsx` |
| A way to mark the row that is open beside a table. | Bold title and `aria-current` on its link. | `src/pages/Tasks.tsx` |
| A filter bar: search, several selects, "Clear filters". | A wrapping row of `Input`, `Select` and `Button`. | `src/pages/Tasks.tsx` |
| An editable description that reads as text until asked. `MarkdownEditor` is always an editor. | A button that swaps `Markdown` for `MarkdownEditor`. | `src/TaskPanel.tsx` |
| A visible label beside a `Switch`, laid out as a settings row. | A row with the words and the switch, joined by `aria-labelledby`. | `src/pages/Settings.tsx` |
| Icons. The package has none. | A few inline SVG drawings. | `src/parts.tsx` |
| One way to write a date. `DateField` asks the app for it. | `formatDay`, and the "late" and "this week" arithmetic from the data's "today". | `src/model.ts` |

## Smaller points

- A `DropdownMenuRadioItem` shows no tick unless you draw one with `DropdownMenuItemIndicator`.
- The screen settings block allows six switches. Five columns and "Group by project" use all six, so a further column would need another design.
- The build warns about `::highlight(...)`, a CSS rule that comes from the library's styles, not from this app.
