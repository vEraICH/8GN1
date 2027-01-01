# DropdownMenu

## Purpose

Shows a list of actions, choices or settings when a button is pressed.

## Use when

- A control has several actions and no room to show them all: the "more" button on a row, an account menu.
- The person picks one of several values from a button, such as a sort order, and the list should not take space until asked for.
- A screen has a few settings that are on or off, and they are turned now and then: what a list shows, for example.

## Do not use when

- There are only two or three actions and room for them. Show them as `Button`s.
- The choices are two to four views that should stay visible. Use `SegmentedControl`.
- The panel holds controls that are not menu items, such as a text field, or checkboxes with an Apply button. Use `Popover`.
- The choice is a field in a form. Use `Select`.
- The list is so long that a person types to find something in it. Use `Combobox`.

## Options

<!-- options:start -->

### DropdownMenu

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `open` | `boolean` |  | Whether the menu is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` | `false` | Whether it is open at first, when `DropdownMenu` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when a person opens or closes it. |

### DropdownMenuTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the trigger, instead of a plain button around it. |

### DropdownMenuContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"bottom"` | The side of the trigger it opens on. It takes the other side when this one has too little room. |
| `align` | `'start' \| 'center' \| 'end'` | `"center"` | Which edge of the trigger it lines up with. It slides along it to stay on the screen. |
| `sideOffset` | `number` | `4` | The gap between the menu and its trigger, in pixels. |

### DropdownMenuItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `disabled` | `boolean` |  | It is shown, and cannot be chosen. |
| `textValue` | `string` |  | The words that typing finds it by, when the item holds more than words. |
| `detail` | `string` |  | One short line under the words that says what the item does. A screen reader hears it after the name. |
| `variant` | `'default' \| 'destructive'` | `"default"` | The look. |
| `onSelect` | `(event: Event) => void` |  | Called when it is chosen, by key, pointer or touch. Then the menu closes. Prevent the event to keep it open. |
| `asChild` | `boolean` |  | Use the one child element as the item, such as a link. |

### DropdownMenuGroup

No options of its own. It accepts the attributes of the element it renders.

### DropdownMenuRadioGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` | `string` |  | The value of the item that is chosen now. |
| `onValueChange` | `(value: string) => void` |  | Called with the value of the item a person chooses. |

### DropdownMenuRadioItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `disabled` | `boolean` |  | It is shown, and cannot be chosen. |
| `textValue` | `string` |  | The words that typing finds it by, when the item holds more than words. |
| `detail` | `string` |  | One short line under the words that says what the item does. A screen reader hears it after the name. |
| `value` (required) | `string` |  | What the group's value becomes when this one is chosen. |
| `onSelect` | `(event: Event) => void` |  | Called when it is chosen, before the group's `onValueChange`. Prevent the event to keep the menu open. |

### DropdownMenuItemIndicator

No options of its own. It accepts the attributes of the element it renders.

### DropdownMenuSwitchItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `disabled` | `boolean` |  | It is shown, and cannot be chosen. |
| `textValue` | `string` |  | The words that typing finds it by, when the item holds more than words. |
| `detail` | `string` |  | One short line under the words that says what the item does. A screen reader hears it after the name. |
| `checked` (required) | `boolean` |  | Whether the switch is on. Controlled: there is no internal state. |
| `onCheckedChange` (required) | `(next: boolean) => void` |  | Called with the NEXT value. The menu stays open. |

### DropdownMenuLabel

No options of its own. It accepts the attributes of the element it renders.

### DropdownMenuSeparator

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

## Composition

```
DropdownMenu
├── DropdownMenuTrigger                    the button that opens it, one, with `asChild`
└── DropdownMenuContent                    the menu, one
    ├── DropdownMenuItem                   an action
    ├── DropdownMenuSwitchItem             a setting that is on or off
    ├── DropdownMenuSeparator              a line between groups
    ├── DropdownMenuGroup                  items that belong together
    │   ├── DropdownMenuLabel              their heading
    │   └── DropdownMenuItem, DropdownMenuSwitchItem
    └── DropdownMenuRadioGroup             one of several
        ├── DropdownMenuLabel              their heading
        └── DropdownMenuRadioItem
            └── DropdownMenuItemIndicator  what is shown on the chosen one: a tick
```

How the parts fit:

- **An action** is a `DropdownMenuItem`. `onSelect` runs once when it is chosen, by key, pointer or touch, and the menu closes. To keep it open, call `event.preventDefault()` in `onSelect`. `variant="destructive"` makes it red. For a link, set `asChild` and put the link in it.
- **A setting** is a `DropdownMenuSwitchItem` with `checked` and `onCheckedChange`, as `Switch` has. The menu stays open, so a person can turn several.
- **One of several** is a `DropdownMenuRadioGroup` with `value` and `onValueChange`, and `DropdownMenuRadioItem`s in it. The menu closes after a choice.
- **A line of detail** is `detail` on a `DropdownMenuItem`, a `DropdownMenuSwitchItem` or a `DropdownMenuRadioItem`: `detail="Estimates, dates and dependencies"`. It stands under the item's words, smaller and in the quiet colour. A screen reader hears it after the name, and typing does not go by it. With an icon, write the icon first and the words right after it as plain text, `<PencilIcon />Rename`: then the detail starts under the words. After words in an element of their own, `<PencilIcon /><span>Rename</span>`, it starts under the icon. When a component of yours writes the first words, put all the words in one element: `<span><PersonName /> (you)</span>`.
- **A tick** is a drawing of your own in a `DropdownMenuItemIndicator`. One without a size gets the size a `Button` gives a drawing. One with a size keeps it: a `size-`, `w-` or `h-` class, `width` or `height`, or a size from around it, such as `[&_svg]:size-3` on the item or a box of its own.
- **A heading names its group** for a screen reader when it stands in the group, or right before it. The menu itself has the name of its trigger.
- **`side` and `align`** place the menu against its trigger, and `sideOffset` is the gap. It takes the other side when there is more room, stays on the screen, and follows its trigger when the page moves. A menu that is longer than the room scrolls.
- **It has the density** of the region its trigger is in. On a phone the items are taller and their text is one step larger.

What it does by itself:

- **It opens** on a press, and with Enter, Space or Down, which go to the first item. Up goes to the last.
- **The keys:** Up and Down move, Home and End jump, and typing goes to the item that begins with the letters. Disabled items are left out. Enter and Space choose. A key that is held down opens or chooses once.
- **The pointer and the keys** light the same one item.
- **It closes** after a choice, on Escape, on a press outside, on a second press of its trigger and when the focus leaves it. Tab closes it and goes on from the trigger. A finger that scrolls does not close it. In a `Popover`, one press on an empty place closes the menu and leaves the popover.
- **The focus goes back** to the trigger after a choice and after Escape. It does not when your `onSelect` gave it another place, a text field for a new name for example, when Tab took it on, or when a press outside closed the menu. In a dialog, a click on nothing is the exception: the focus goes back to the trigger, because it would lie on the dialog and the Tab key would start at its top. A tap with a finger on nothing leaves it on the dialog.
- **The keys stay alive** when the lit item becomes disabled, while a setting is saved for example, and when it goes away.
- **The page behind stays alive.** A press on something outside closes the menu and does its own work too.

**In a row that has its own click,** stop the click on the cell around the menu: `<TableCell onClick={(event) => event.stopPropagation()}>`. Without that, the press that opens the menu also presses the row, and so does a choice.

## Samples

| Sample | Shows |
| --- | --- |
| `actions` | Plain items, a disabled item, a separator and a destructive item |
| `pickOne` | A labelled group that picks one of several, with a tick |
| `settings` | Settings that are on or off, one of them disabled, and an action under them |
| `settingsWithDetail` | A screen's settings, each with a line of `detail` |

Each sample shows a button; the menu opens when it is pressed.

## Rules

1. **Put a destructive item last, after a separator.** It should be the hardest item to hit by accident.
2. **Use `onSelect`, not `onClick`:** it runs once for a key, the pointer and a touch, and it can keep the menu open. A `DropdownMenuSwitchItem` has `onCheckedChange`.
3. **A destructive item still confirms.** Open a `ConfirmDialog` from it.
4. **Label items with a verb:** "Rename", "Duplicate". For a group that picks one, label them with the values. For a setting, name what is on: "Finished work".
5. **Keep it to about eight items.** Group longer lists with separators and labels, or rethink the design.
6. **Do not put controls other than menu items inside,** also no `Switch`: that is `DropdownMenuSwitchItem`. A panel with other controls is a `Popover`.
7. **Do not restyle with `className`,** except `justify-between` on a radio item to push its tick to the right. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
8. **Do not put a menu or a `Dialog` in a menu.** For the next step, open a `Dialog` that stands beside the `DropdownMenu`, from `onSelect`. One written inside the menu closes with it at once.
9. **A `detail` is a few words that say what the item does.** Not a sentence, and no full stop: "Estimates, dates and dependencies". Keep it under about 40 characters, or it takes two lines on a phone. Never a state the person must see, such as "3 unsaved" or an error: a closed menu hides it.
10. **Give most items of a menu a `detail`, or none.** Otherwise the rows jump in height.
