# What the component library lacked

This is what the app needed from `@8gn1/ui` 0.1.1 and did not find, and what was built instead. The first five are the ones worth proposing as components.

## Missing components

| Needed | What the library has | What was built |
| --- | --- | --- |
| App navigation: a side bar with nested places on a desk, a tab bar on a phone, both marking the current place | A `sidebar` colour, but no navigation component | `Shell`, `NavLink` and `TabLink` in `src/App.tsx`, as plain links |
| A side panel: one record beside the list, the whole screen on a phone | `Modal` covers the list. `FieldRow` expects a panel but there is none to put it in | An `aside` in `src/App.tsx`, with its own close link, focus on the title, and the page switched off (`inert`) when the panel covers it |
| A link | `Button asChild` for links that look like buttons only | `TextLink` in `src/parts.tsx` |
| A list of rows | `Table` (columns) and `Card` (a surface) | `ul` lists inside a `Card`, on My work, Projects, one project and Settings |
| View settings for a screen with no Simple and Advanced modes | `ScreenSettings` always shows the mode mark, so it cannot be used here; `SettingsSwitch` belongs inside it | A `Popover` holding labelled `Switch`es (`ViewSettings` in `src/pages/Tasks.tsx`) |

## Missing options

- **A button big enough for a thumb.** The largest `Button` is 26px tall. `TapButton` in `src/parts.tsx` makes it taller on a phone. It switches off the checker's `no-restyle` rule for one line, with the reason written beside it.
- **Phone sizes on fields.** `InlineValue` grows to 44px with 16px text on a phone, but `Input`, `Select`, `Textarea`, `Switch` and the dropdown menu's rows do not. They were left as they are, so they are small to tap, and an iPhone will zoom in when a field is focused.
- **A grouped table.** `Table` has no group heading row. The grouping by project uses a `TableHead` across all columns.
- **A selected table row.** `TableRow` has no such option. The open task has a bar beside its title.
- **A neutral or "Not started" badge for no priority.** `Badge` has no `none`. Priority is shown with `PriorityIcon` and a word.
- **A stage name of our own.** `Badge` calls the middle stage `in_progress`; the data calls it `doing`. This is only a mapping.
- **A short list mode for `PeoplePicker`.** It is built around project members and access checks. Our six people are all passed as one group, `projectKey` is empty, and `canGrantAccess` is always false.

## Missing pieces around the components

- **Icons.** The package has no general icons (menu, close, back, settings). The app uses words, and one text arrow for "Close task".
- **Date formatting.** `InlineDate` requires a `format` function; `formatDay` is in `src/model.ts`.
- **A router.** Addresses after `#` are read by `src/router.ts`.
