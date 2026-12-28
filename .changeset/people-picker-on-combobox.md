---
"@8gn1/ui": minor
---

`PeoplePicker` is a field to type in, built on `Combobox`. It finds by name itself, takes several people with `multiple`, sends its value in a form, and works on a phone. This breaks code that uses the old one.

```tsx
<PeoplePicker value={owner} onValueChange={setOwner} me={me} nobodyLabel="Unassigned">
  <PeopleGroup label="This project" people={members} />
  <PeopleGroup label="Everyone else" people={others} />
</PeoplePicker>
```

What goes, and what to do instead:

| Gone | Instead |
| --- | --- |
| `children` as the control that opens it | Nothing: it is a field itself. For a value that reads as text, set `inline` and `aria-label` |
| `groups` with `me`, `project` and `everyone` | `me`, and one `PeopleGroup` for each group, with your own heading |
| `groups.open` | Nothing: every group is open |
| `onChange(id, { grantAccess })` | `onValueChange(id)` |
| `query`, `onQueryChange` | Nothing: it finds by name. For a search on a server, `filter={false}` and `onInputValueChange` |
| `viewerId` | `me` |
| `projectKey`, `canGrantAccess`, and `canView` and `grantRole` of a person | Ask with a `ConfirmDialog` after the choice, before you save it |
| `recent` of a person | Write it in `detail` |
| "Unassigned", always there | `nobodyLabel="Unassigned"` |
| `labels`: `search`, `assignToMe`, `unassigned`, `thisProject`, `everyoneElse`, `recent`, `show`, `hide`, `cantSee`, `guardTitle`, `guardBody`, `addAndAssign`, `cancel`, `noAccess` | Gone with what they named. `empty` stays; `you`, `nobody`, `matches`, `remove` and `chosen` are new |
| The key I for "Assign to me" | The person using the app is first in the list: Down, then Enter |
| The types `PickerPerson`, `PickerGroups` | `Person`, `PeopleGroupProps` |

It closes itself after a choice. `value`, `open`, `onOpenChange` and `labels` keep their names.
