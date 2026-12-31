# Combobox

## Purpose

Lets a person type to find one choice, or several, in a long list.

## Use when

- The person picks one of many known choices: a country, a customer, a project. More than about 15, or any list they would rather search than scan.
- The choices are found on a server while the person types.
- Several are chosen from such a list, with `multiple`: countries to ship to, labels on a task.
- A choice needs more than words to be told from the others: an avatar, a badge.

## Do not use when

- There are up to about 15 fixed choices. Use `Select`, which opens the phone's own picker.
- There are a few choices, all worth seeing at once. Use `SegmentedControl` or `RadioGroup`, or a `Checkbox` for each when several may be chosen.
- The person may type anything, and a choice is only a help. Use `Input`: this field never keeps text that is not a choice.
- The list holds actions and not values. Use `DropdownMenu`.

## Options

<!-- options:start -->

### Combobox

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `multiple` | `boolean & Multiple` | `false` | Several may be chosen. The value is then a list of strings. |
| `value` | `Multiple extends true ? string[] : string \| null` |  | The chosen item's value, or `null` for none, when you keep the state yourself. With `multiple`, a list. Use it with `onValueChange`. |
| `defaultValue` | `Multiple extends true ? string[] : string \| null` |  | What is chosen at first, when `Combobox` keeps the state. |
| `onValueChange` | `(value: Multiple extends true ? string[] : string \| null) => void` |  | Called with the new value when a person chooses, or with `null` when they empty the field. With `multiple`, with the new list. |
| `open` | `boolean` |  | Whether the panel is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` | `false` | Whether it is open at first, when `Combobox` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when a person opens or closes it. |
| `inputValue` | `string` |  | The text a person is typing, when you keep it yourself. Empty when nobody is typing. |
| `onInputValueChange` | `(text: string) => void` |  | Called with the typed text as it changes, and with an empty text when the typing has ended. For a search on a server. |
| `filter` | `boolean` | `true` | `false` switches the built-in finding off: every item you give is shown. |
| `name` | `string` |  | Its name in a form. The form gets the chosen value, or nothing. With `multiple`, each chosen value under this name. |
| `disabled` | `boolean` | `false` |  |
| `required` | `boolean` | `false` | Something must be chosen: the form is not sent without a choice. Without `multiple`, a person cannot empty the field. |

### ComboboxInput

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |
| `removeLabel` | `(words: string) => string` | `removes` | With `multiple`, the name of the button that removes a chosen item. In English when you leave it out: "Remove Germany". |
| `chosenLabel` | `(count: number, removed?: string) => string` | `chosen` | With `multiple`, what a screen reader says about the chosen ones. In English when you leave it out: "2 chosen", and after a removal "Germany removed, 1 chosen". |

### ComboboxContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"bottom"` | The side of the field it opens on. It takes the other side when this one has too little room. |
| `align` | `'start' \| 'center' \| 'end'` | `"start"` | Which edge of the field it lines up with. It slides along it to stay on the screen. |
| `countLabel` | `(count: number) => string` | `matches` | What a screen reader says when the number of matches changes. In English when you leave it out: "3 matches". |

### ComboboxGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `React.ReactNode` |  | The heading over its items. |

### ComboboxItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What the Combobox's value becomes when this one is chosen. |
| `disabled` | `boolean` | `false` | It is shown, and cannot be chosen. |
| `textValue` | `string` |  | The words that are searched and shown in the field, when the item holds more than words. |

### ComboboxEmpty

No options of its own. It accepts the attributes of the element it renders.

### ComboboxLoading

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

`ComboboxInput` also accepts what `Input` does: `id`, `placeholder`, `readOnly`, `aria-invalid` and so on. Its name in a form, `disabled` and `required` stand on `Combobox`.

A word too long for its row breaks. An element of your own in the row, an avatar or a number, stays whole; if its words may be that long, give it `wrap-anywhere`.

With forced colours (Windows' contrast themes) the item the keyboard is on has the system's own colours for what is chosen, so draw an icon in an item in `currentColor`. A chosen item keeps its tick; chosen and disabled, it has an edge too. An invalid field has an edge of 2 pixels, and what is disabled is in the system's grey, not faded.

## Composition

```
Combobox
├── ComboboxInput          the field, one; with `multiple` it holds the chosen items too
└── ComboboxContent        the panel, one
    ├── ComboboxLoading    the words while a search runs, optional
    ├── ComboboxEmpty      the words when nothing matches, one
    ├── ComboboxGroup      a heading over some items, optional
    │   └── ComboboxItem
    └── ComboboxItem       a choice, one or more
```

How the parts fit:

- **Finding.** Typing opens the panel and leaves the items whose words match. Capitals, accents and the kind of apostrophe make no difference: "cote d'ivoire" finds "Côte d’Ivoire". Every word that is typed must be somewhere in the item, in any order. The items keep the order you gave them.
- **Which one Enter takes while you type:** the chosen one, while it matches, so that of two with one name it stays the same one; else the first that matches.
- **Keys.** Down and Up move, Home and End jump, Enter chooses and closes, Escape closes and puts the chosen words back. A press on the field opens the whole list. The focus stays in the field all the time.
- **On a page drawn by a server** the chosen words are there at once when the items stand in the `Combobox` itself. Items inside a component of your own are read in the browser, so the field fills a moment later.
- **Leaving.** Half a word goes, and the chosen words come back. The whole name of a choice counts as choosing it. When two have the same name, only a press or Enter in the list tells them apart. An emptied field means none, unless it is `required`. A `required` field with half a word and nothing chosen is not valid, also when your code sends the form with `requestSubmit()`.
- **The form** gets the chosen value under `name`. When nothing is chosen it gets nothing.
- **The panel** is at least as wide as the field and takes the density of the region the field is in. It stands under the field, or above it when there is more room, and never under a phone's keyboard.
- **On a phone** the items are taller and their text is one step larger, as the field's is.

### Several choices

Set `multiple`, and the value is a list of strings.

```tsx
<Combobox multiple value={codes} onValueChange={setCodes}>
  <ComboboxInput id="countries" placeholder="Choose countries" />
  …
</Combobox>
```

- **Each chosen item stands in the field** as a small neutral `Badge` with a button that removes it, in the order they were chosen. The place to type comes after them. The field grows by lines, each as high as the first.
- **Choosing leaves the panel open** and clears the typed text, so the next one can be found. Escape or a press outside closes it.
- **In the list** the chosen ones stay, with a check. Choosing one again removes it.
- **Keys.** Backspace in an empty text removes the last one. Left and Right go through them, and Delete or Backspace removes the one that has the focus. The Tab key goes past them.
- **The form** gets one value for each, under the same `name`.
- **A label beside the field** (`Field`, or `<label htmlFor>`) is better here than one around it. Both work, but around it the chosen names become a part of the field's name.
- **A screen reader** hears how many are chosen, and each removal. `chosenLabel` and `removeLabel` give those words in your language.

### A search on a server

Set `filter={false}`, search with the text from `onInputValueChange`, and give the items that were found.

```tsx
<Combobox value={id} onValueChange={setId} filter={false} onInputValueChange={search}>
  <ComboboxInput id="customer" placeholder="Choose a customer" />
  <ComboboxContent>
    {searching && <ComboboxLoading>Searching customers</ComboboxLoading>}
    <ComboboxEmpty>No customer matches.</ComboboxEmpty>
    {found.map((c) => (
      <ComboboxItem key={c.id} value={c.id}>{c.name}</ComboboxItem>
    ))}
  </ComboboxContent>
</Combobox>
```

The text is empty when nobody is typing. While `ComboboxLoading` is there, Enter chooses nothing by itself, because the list still belongs to the text before.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | One country from a list, in `Field` |
| `groups` | Items under headings, with an avatar in each, and one that cannot be chosen |
| `empty` | Typed words that match nothing |
| `loading` | A search on a server that is still running |
| `sizes` | The four heights |
| `several` | Several choices, each with a button that removes it |
| `severalSizes` | Several in the four heights: empty, one line, more lines |
| `severalStates` | Several, disabled and with an error |
| `states` | Nothing chosen, disabled, and with an error |

## Rules

1. **Give it a name** with `Field`, a `<label>` or `aria-label`, as every field. The list takes the same name.
2. **Always put a `ComboboxEmpty` in the panel,** and write what did not match: "No country matches." Without it a person who mistypes sees an empty box.
3. **Set `textValue` when an item holds more than words, or when its words arrive later.** It is what is searched and what the field shows. An avatar's initials would be part of the name otherwise, and words that a part of your own writes after the item is there are not read.
4. **Give every item its own `value`,** and keep it when the words change. The value is stored; the words are only shown.
5. **With `filter={false}`, keep the chosen item in the list you start with.** The field learns its words from there. An item it has shown once may leave the list.
6. **Show `ComboboxLoading` while a search runs.** Without it the old list looks like the answer.
7. **Do not restyle with `className`,** except to set a width on `ComboboxInput` or `ComboboxContent`. For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
8. **Not for many thousands of items.** Every item is built at once. Search such a list on a server.
9. **With `multiple`, give the field a width that holds a few names.** In a narrow place every name takes a line, and the field pushes the page down.
