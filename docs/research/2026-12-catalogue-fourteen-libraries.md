# The catalogue against fourteen libraries

27 December 2026. Research by the lead agent, asked for by the owner. It widens `2026-12-catalogue-gap.md` from two libraries to fourteen. It ships nothing.

**Result.** Counting how many of fourteen popular React libraries have each part gives a ranking that does not depend on anyone's taste.

1. **Every part decided for 0.2.0 today is confirmed.** Radio group is in 14 of 14, combobox in 13, badge, spinner, breadcrumbs and pagination in 10, banner in 9.
2. **Four parts rank high and are not in 8GN1 or its plan:** slider (12), text and headings (11), sheet or drawer (10) and link (10).
3. **The wider view adds parts the first comparison missed,** and they matter for forms and workflows: number input (8), stepper (7), tree (7) and file upload (6).
4. **Two of our own patterns are not ours alone.** Three libraries have an edit-in-place part, and four have a list of labels and values. That supports keeping both, and gives each a name agents may know.

## How it was counted

- **The fourteen:** shadcn/ui, Kumo, Material UI, Ant Design, Chakra UI, Mantine, React Aria, HeroUI, Radix Themes, Base UI, Primer, Carbon, Ark UI, Headless UI.
- For twelve of them, the list is the component folders in the library's main package, read from its repository on 27 December 2026. For shadcn/ui it is its components page; for Kumo its repository.
- **Four of the fourteen give behaviour and no look:** React Aria, Base UI, Ark UI and Headless UI. They have no card, badge or spinner by design. So for a part that is only a look, 10 of 14 means every library that could have it.
- Each part was matched by name, with the names different libraries use for the same thing counted together. **A name match is not proof of the same abilities.**
- **Only the main package was read.** Charts, data tables and date pickers often live in a second package of the same library, so their counts here are too low.
- The matching was done by a script from a list of names I wrote. A wrong synonym would move a count by one or two. The order of the top is not in doubt; the exact number of a middle row is.

## Every part, by how many of the fourteen have it

| Part | Of 14 | 8GN1 |
|---|---|---|
| Checkbox | 14 | In 8GN1 |
| Switch | 14 | In 8GN1 |
| Radio group | 14 | Decided for 0.2.0 |
| Select | 14 | In 8GN1 |
| Dialog | 14 | In 8GN1 |
| Popover | 14 | In 8GN1 |
| Tooltip | 14 | In 8GN1 |
| Menu | 14 | In 8GN1 |
| Button | 13 | In 8GN1 |
| Input | 13 | In 8GN1 |
| Combobox | 13 | Decided for 0.2.0 |
| Tabs | 13 | In 8GN1 |
| Collapse | 13 | In 8GN1 |
| Field (label, help, error) | 12 | In 8GN1 |
| Progress bar | 12 | In 8GN1 |
| Segmented control | 12 | In 8GN1 |
| Slider | 12 | Not in 8GN1 |
| Toast | 11 | In 8GN1 |
| Avatar | 11 | In 8GN1 |
| Text and headings | 11 | Not in 8GN1 |
| Card | 10 | In 8GN1 |
| Badge (a label with a tone) | 10 | Decided for 0.2.0 |
| Spinner | 10 | Decided for 0.2.0 |
| Breadcrumbs | 10 | Decided for 0.2.0 |
| Pagination | 10 | Decided for 0.2.0 |
| Sheet or drawer | 10 | Not in 8GN1 |
| Link | 10 | Not in 8GN1 |
| Textarea | 9 | In 8GN1 |
| Table | 9 | In 8GN1 |
| Skeleton | 9 | In 8GN1 |
| Banner (alert on the page) | 9 | Decided for 0.2.0 |
| Button group | 9 | Not in 8GN1 |
| Separator | 9 | Not in 8GN1 |
| Label | 8 | In 8GN1 |
| Date picker | 8 | Not in 8GN1 · a plug-in for us |
| Tag input | 8 | Not in 8GN1 |
| Accordion | 8 | Not in 8GN1 |
| Toolbar | 8 | Not in 8GN1 |
| Keyboard key | 8 | Not in 8GN1 |
| Number input | 8 | Not in 8GN1 |
| Layout parts (stack, grid) | 8 | Not in 8GN1 |
| Empty state | 7 | In 8GN1 |
| Sidebar or app shell | 7 | Decided for 0.2.0 |
| Stepper | 7 | Not in 8GN1 |
| Tree | 7 | Not in 8GN1 |
| Scroll area | 7 | Not in 8GN1 |
| List | 7 | Not in 8GN1 |
| Confirm dialog | 6 | In 8GN1 |
| Hover card | 6 | In 8GN1 |
| Code block | 6 | Not in 8GN1 · a plug-in for us |
| Meter | 6 | Not in 8GN1 |
| One-time code | 6 | Not in 8GN1 |
| File upload | 6 | Not in 8GN1 |
| Color picker | 6 | Not in 8GN1 |
| Input group | 5 | Not in 8GN1 |
| Copy text | 5 | Not in 8GN1 |
| Password input | 5 | Not in 8GN1 |
| Rating | 5 | Not in 8GN1 |
| Splitter | 5 | Not in 8GN1 |
| Number tile | 4 | Decided: a block |
| Context menu | 4 | Not in 8GN1 |
| Menubar | 4 | Not in 8GN1 |
| Timeline | 4 | Not in 8GN1 |
| Icon button | 4 | In 8GN1 |
| Navigation menu | 4 | Not in 8GN1 |
| Carousel | 4 | Not in 8GN1 |
| Tour | 4 | Not in 8GN1 |
| QR code | 4 | Not in 8GN1 |
| Label and value list | 4 | In 8GN1, ours today as FieldRow |
| Avatar group | 3 | In 8GN1 |
| Data table | 3 | Not in 8GN1 · a plug-in for us |
| Command palette | 3 | Not in 8GN1 |
| Time picker | 3 | Not in 8GN1 |
| Edit in place | 3 | In 8GN1, ours today as InlineValue and InlineDate |
| Date range | 2 | Not in 8GN1 · a plug-in for us |
| Chart | 2 | Not in 8GN1 · a plug-in for us |

## The gap that is left, in order

| Part | Of 14 |
|---|---|
| Slider | 12 |
| Text and headings | 11 |
| Sheet or drawer | 10 |
| Link | 10 |
| Button group | 9 |
| Separator | 9 |
| Date picker | 8 |
| Tag input | 8 |
| Accordion | 8 |
| Toolbar | 8 |
| Keyboard key | 8 |
| Number input | 8 |
| Layout parts (stack, grid) | 8 |
| Stepper | 7 |
| Tree | 7 |
| Scroll area | 7 |
| List | 7 |
| Code block | 6 |
| Meter | 6 |
| One-time code | 6 |
| File upload | 6 |
| Color picker | 6 |
| Input group | 5 |
| Copy text | 5 |
| Password input | 5 |
| Rating | 5 |
| Splitter | 5 |
| Context menu | 4 |
| Menubar | 4 |
| Timeline | 4 |
| Navigation menu | 4 |
| Carousel | 4 |
| Tour | 4 |
| QR code | 4 |
| Data table | 3 |
| Command palette | 3 |
| Time picker | 3 |
| Date range | 2 |
| Chart | 2 |
