# PeoplePicker

## Purpose

A panel for choosing which person a piece of work belongs to, with search, the project's people first, and a check when the chosen person cannot see the project.

## Use when

- A work item has one owner or assignee, and people pick them from the members of a project and of the wider workspace.

## Do not use when

- You are picking several people. This picks one, or nobody.
- You are picking from a short fixed list that is not people. Use `Select` or `DropdownMenu`.
- You are picking an AI agent. The picker lists people only.
- Your app has no idea of a project with members and people outside it. The picker's groups and its access check assume that.

## Options

<!-- options:start -->

### PeoplePicker

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactElement` |  | The trigger (rendered `asChild`, so pass a single focusable element). |
| `groups` (required) | `PickerGroups` |  |  |
| `value` (required) | `string` |  | The current assignee id, or null for unassigned. |
| `onChange` (required) | `(id: string, opts: { grantAccess: boolean }) => void` |  |  |
| `query` (required) | `string` |  |  |
| `onQueryChange` (required) | `(query: string) => void` |  |  |
| `viewerId` (required) | `string` |  |  |
| `projectKey` (required) | `string` |  |  |
| `canGrantAccess` (required) | `boolean` |  | The viewer holds `project:manage_members`: the guard offers "Add … and assign". |
| `labels` | `Partial<PeoplePickerLabels>` |  |  |
| `open` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |

<!-- options:end -->

What each option does:

- `children`: the control that opens the picker. One element that can take focus, usually a `Button variant="inline"`.
- `groups`: the people to show, already sorted by you: `me` (the person using the app, or `null`), `project` (members of this project) and `everyone` (everyone else). Set `open.everyone` to `true` when a search matched someone in `everyone`.
- `value`: the id of the person chosen, or `null` for nobody.
- `onChange(id, { grantAccess })`: called when a choice is made. `id` is `null` for "Unassigned". `grantAccess` is `true` when the person confirmed adding someone to the project; then you must add them as well as assign them.
- `query` and `onQueryChange`: the search text. You hold it, and you filter `groups` by it. The picker does no searching.
- `viewerId`: the id of the person using the app.
- `projectKey`: the project's short name, used in messages such as "can't see Harbour".
- `canGrantAccess`: whether the person using the app may add members to this project.
- `labels`: any of the picker's words, to change or translate them. `DEFAULT_PEOPLE_PICKER_LABELS` has the English.
- `open` and `onOpenChange`: to control whether it is open.

Each person has an `id` and a `name`, and optionally:

- `detail`: small text after the name, such as a role.
- `recent`: marks them "recent".
- `canView`: `false` when they cannot see this project.
- `grantRole`: the role offered when adding them, `contributor` or `commenter`.

When someone who cannot see the project is picked: if `canGrantAccess` is true, the picker asks to add them and assign; if not, it explains that only a project admin can.

Keyboard: focus starts in the search box. Down moves into the list and through it, Up from the first row goes back to the box, Enter picks, Escape closes, and the letter I picks "Assign to me".

## Samples

| Sample | Shows |
| --- | --- |
| `unassigned` | Nobody chosen |
| `assigned` | Someone chosen |
| `searching` | A search across the groups, with a person who cannot see the project |
| `noMatch` | A search with no match |

Each sample shows a value; the picker opens when it is pressed. In `searching`, pick Sam Okoro to see the question about adding him.

## Rules

1. **You do the searching and grouping.** Filter by `query`, put members in `project` and the rest in `everyone`, and set `open.everyone` when the search matched there.
2. **Set `canView: false` truthfully,** and handle `grantAccess: true` by adding the person to the project before assigning. If you ignore it, work is given to someone who cannot open it.
3. **The picker does not close itself after a choice.** Control `open`, and set it to false in `onChange`, as the samples do.
4. **The trigger is one control that can take focus, with a name that includes the current value:** "Owner: Robin Stone".
5. **Pass `labels` for every language other than English.**
6. **Do not list agents.** Work belongs to a person.
