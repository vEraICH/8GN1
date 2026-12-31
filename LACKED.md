# What the component library did not have

What we needed from `@8gn1/ui` and its two plug-ins, did not find, and built in the app.

| Needed | What we built | Where |
| --- | --- | --- |
| **A list beside an open record** (list and detail). `Dialog size="lg"` covers the list, and there is no side panel or drawer component. | Our own two-column layout inside `ShellMain`: each side scrolls by itself, the task takes the screen below 1024 px, and we move the focus and restore the phone's scroll position ourselves. | `src/App.tsx`, `src/route.ts` |
| **A list of rows** with a title, a line of details and one action. The `Table` instructions say to use a list for one field per item, but there is no list component. | A `ul` with dividers inside a `Card`. | `src/MyWork.tsx`, late tasks in `src/Projects.tsx` |
| **A table that works on a phone.** `Table` only scrolls sideways. | Used it as it is. We let long titles wrap, against `table.md` rule 5 (marked in the code). | `src/Tasks.tsx` |
| **Groups in a table.** There is no group row. | A row with one `TableHead` across all columns. | `src/Tasks.tsx` |
| **A filter bar.** | `Input` and three `Select`s in a wrapping row, with "Clear filters". | `src/Tasks.tsx` |
| **A way to change a priority or a stage in place.** `DateField` and `PeoplePicker` have `inline`; `Select` does not. | An inline `Button` that opens a `DropdownMenu` of radio items, with our own tick. | `InlineChoice` in `src/TaskPanel.tsx` |
| **A comment thread.** | A list with `Avatar`, name, time and text, then a `Textarea` and a `Button`. | `Comments` in `src/TaskPanel.tsx` |
| **Text that is read and then edited.** `Markdown` and `MarkdownEditor` are separate. | An Edit / Done button that swaps one for the other. | `Description` in `src/TaskPanel.tsx` |
| **A date formatter.** `DateField` asks the app for one. | `formatDay` and `formatWhen`. | `src/model.ts` |
| **Icons.** The package has none. | Our own SVGs for the navigation, the settings gear and the tick. | `src/parts.tsx`, `src/TaskPanel.tsx` |
| **A router**, or help with addresses after `#`. | A small hash router. | `src/route.ts` |
| **A switch with a visible label** as one part. | A `span` and a `Switch` tied with `aria-labelledby`. | `src/Settings.tsx` |
