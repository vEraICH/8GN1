# PeoplePicker

## Purpose

Lets a person choose who a piece of work belongs to, by typing a name: one person, several, or nobody.

## Use when

- A piece of work has an owner, and people pick them from the members of a project or a workspace.
- Several people are chosen, with `multiple`: reviewers, or who gets a message.

## Do not use when

- The items are not people. Use `Combobox`, or `Select` for a short list.
- You only show who works on something. Use `Avatar` or `AvatarStack`.
- You are picking an AI agent. The picker lists people only.

## Composition

```tsx
import { PeopleGroup, PeoplePicker } from "@8gn1/ui";

<Field label="Owner" htmlFor="owner">
  <PeoplePicker id="owner" value={owner} onValueChange={setOwner} me={me} nobodyLabel="Unassigned">
    <PeopleGroup label="This project" people={members} />
    <PeopleGroup label="Everyone else" people={others} />
  </PeoplePicker>
</Field>
```

```
PeoplePicker           the field and its list, one
├── PeopleGroup        people under a heading, one or more
└── ComboboxLoading    only while a search on a server runs
```

A person has an `id` and a `name`, and may have:

- `detail`: small words after the name, such as a role. They are not searched.
- `avatar`: the address of their picture. Without it their initials are shown.
- `disabled`: shown, and cannot be chosen.

### How the parts fit

- **It is a `Combobox`** whose items are people. Finding, keys, the phone and the form work as [combobox.md](../combobox/combobox.md) says.
- **`me` comes first,** marked "you", and not a second time in a group.
- **Give each person once.** Someone in two groups, such as "Recent" and "Everyone", has a check in both, and typing their whole name does not choose them.
- **`nobodyLabel` adds an entry that means nobody.** Choosing it gives `null`, and a form gets nothing. While nobody is chosen the field shows its words.
- **With `required`** the field stays empty until a person is chosen, and the form is not sent before.
- **With `multiple`** the value is a list of ids. There is no entry for nobody: an empty list is nobody.
- **With forced colours** (Windows' contrast themes) the person the keyboard is on has the system's own colours, and an invalid or disabled field looks as a `Combobox` does.

### In a row of details

`inline` reads as text, as `Button variant="inline"` does. A press turns it into the field, with the list open, and the name stays where it is. It turns back after a choice, with Escape, or when the field is left. With `multiple` it stays the field while people are added.

```tsx
<Field label="Owner" htmlFor="owner" orientation="horizontal">
  <PeoplePicker inline id="owner" aria-label="Owner" value={owner} onValueChange={setOwner}>…</PeoplePicker>
</Field>
```

### A search on a server

```tsx
<PeoplePicker filter={false} onInputValueChange={search} value={owner} onValueChange={setOwner}>
  {searching ? <ComboboxLoading>Searching people</ComboboxLoading> : <PeopleGroup label="Found" people={found} />}
</PeoplePicker>
```

`me` and the entry for nobody do not stand first while there is typed text. If the server finds the person using the app, they stand in their group like everyone else. The chosen person must be in a group, or be `me`, when the picker is first drawn. After that their name stays, also when a search takes them out of the list.

## Options

<!-- options:start -->

### PeopleGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The heading over these people. |
| `people` (required) | `readonly Person[]` |  |  |

### PeoplePicker

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  | One `PeopleGroup` or more, and a `ComboboxLoading` while a search on a server runs. |
| `multiple` | `boolean & Multiple` | `false` | Several people may be chosen. The value is then a list of ids. |
| `value` | `Multiple extends true ? string[] : string \| null` |  | The chosen person's id, or `null` for nobody, when you keep the state yourself. With `multiple`, a list. Use it with `onValueChange`. |
| `defaultValue` | `Multiple extends true ? string[] : string \| null` |  | Who is chosen at first, when `PeoplePicker` keeps the state. |
| `onValueChange` | `(value: Multiple extends true ? string[] : string \| null) => void` |  | Called with the new id when a person is chosen, or with `null` for nobody. With `multiple`, with the new list. |
| `me` | `Person` |  | The person using the app. They are shown first, and not again in a group. |
| `nobodyLabel` | `string` |  | When given, the list has an entry with these words that means nobody: "Unassigned". Not with `multiple`. |
| `inline` | `boolean` | `false` | Read as text, as an inline Button does, for a row of details. It becomes the field when it is pressed. Needs `aria-label`. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |
| `filter` | `boolean` |  | `false` switches the built-in finding off: everyone you give is shown. For a search on a server. |
| `inputValue` | `string` |  | The text a person is typing, when you keep it yourself. Empty when nobody is typing. |
| `onInputValueChange` | `(text: string) => void` |  | Called with the typed text as it changes, and with an empty text when the typing has ended. |
| `open` | `boolean` |  | Whether the list is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when a person opens or closes it. |
| `name` | `string` |  | Its name in a form. The form gets the chosen id, or nothing for nobody. With `multiple`, each id under this name. |
| `disabled` | `boolean` | `false` |  |
| `required` | `boolean` | `false` | Someone must be chosen: the form is not sent without. |
| `labels` | `Partial<PeoplePickerLabels>` |  | The words of the picker, to change or translate them. |

<!-- options:end -->

## Samples

| Sample | Shows |
| --- | --- |
| `unassigned` | Nobody chosen |
| `assigned` | Someone chosen |
| `searching` | A search across the groups, with a person who cannot be chosen |
| `noMatch` | A name that nobody has |
| `several` | Several people |
| `inline` | In a row of details, as text until it is pressed |

## Rules

1. **Let it do the finding.** Give it everyone. Only for a search on a server set `filter={false}` and give it what the server found.
2. **Ask about access yourself.** If the chosen person cannot see the project, ask with a `ConfirmDialog` after the choice, before you save it. Otherwise work is given to someone who cannot open it.
3. **It closes itself after a choice.** Do not control `open` for that.
4. **Give it a name that says what the person is:** "Owner". A `Field` with `htmlFor` does it. `inline` always needs `aria-label` (or `aria-labelledby`); the chosen name is added to it: "Owner: Robin Stone".
5. **Pass `labels` for every language other than English.** `DEFAULT_PEOPLE_PICKER_LABELS` has the English.
6. **Do not list agents.** Work belongs to a person.
7. **Do not restyle with `className`,** except to set a width. For a height, pick a `size`. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
8. **Put `PeopleGroup` directly inside,** or in a fragment. Inside a component of your own the list works, but the chosen name is not known until the list is drawn. The page of a server has an empty field then, and `inline` shows the id until it is opened for the first time.
