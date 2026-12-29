# What the component library lacked

`@8gn1/ui` 0.1.1. For each: what was needed, and what the app does instead.

## Missing, so built here

| Needed | Why nothing fitted | What we built |
| --- | --- | --- |
| A status label for a customer (active, on hold, ended) | `Badge` has only work states and priorities, and its rules forbid borrowing one for its colour. | `StatusLabel` in `src/parts.tsx`: a coloured dot and the word. |
| Main navigation (side bar at a desk, row on a phone) | No navigation component. `Tabs` is not for moving between pages. | Links in `src/App.tsx`. |
| Links | No `Link` component or link style. | A shared class, `linkClass`. |
| Routing with addresses, and "leave without saving?" | Not part of the library. `ConfirmDialog` gives the question only. | `src/router.tsx`, on the browser's history. |
| A big number with a label | No stat or metric component. | `Stat` in `src/parts.tsx`, inside a `Card`. |
| A page heading with its action or status | No page header. | `PageHeader` in `src/parts.tsx`. |
| Chart figures as text | The chart rules ask for the numbers in text, but `BarChart` adds none. | `ChartText`, a list only screen readers get. |
| A description list for a record (the contract) | `FieldRow` is for narrow panels; its label column is too narrow and long text does not suit it. | A `<dl>` on the customer page. |
| A list of notes | No list or timeline component. | A plain list on the customer page. |

## Present, but short of what was needed

- **Choosing a country (31 options).** `Select` is meant for up to about 15, and there is no searchable list. We use `Select` anyway. **Proposed:** a `Combobox` with search.
- **Choosing who looks after a customer.** `input.md` says to use `PeoplePicker` for a teammate, but it assumes projects, access rights and "assign". We use `Select`. **Proposed:** a plain people select.
- **Sorting the customer table.** `Table` has no sorting. We put a `Select` above it.
- **The table on a phone.** It only scrolls sideways. There is no stacked layout, so we added a line saying to swipe.
- **Spacing inside cards.** The checker refuses layout classes such as `gap-2` on `CardContent` and `CardFooter`, so each needs an extra wrapper.
- **A plan to choose.** `OptionPicker` confirms a choice but shows one detail line per option, and each plan has three, plus a price and "your plan". We use `Card`s and `ConfirmDialog`.
- **A neutral mark for "Your plan".** `Badge` has no neutral look. It is a tick and text.