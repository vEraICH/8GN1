# Popover

## Purpose

Shows a small panel next to the control that opened it, for content that is not a list of actions.

## Use when

- A control opens a few related settings or a small picker: filters, a colour choice, a date range.
- The page behind should stay visible, and pressing outside should simply close the panel.

## Do not use when

- The panel is a list of actions or choices. Use `DropdownMenu`, which adds the keyboard behaviour a menu needs.
- The panel only explains the control in a few words. Use `Hint`.
- The panel shows details when the pointer rests on something. Use `HoverCard`.
- The task must be finished or cancelled before going on. Use `Dialog`.

## Options

<!-- options:start -->

### Popover

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `open` | `boolean` |  | Whether the panel is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` | `false` | Whether it is open at first, when `Popover` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when a person opens or closes it. |

### PopoverTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the trigger, instead of a plain button around it. |

### PopoverAnchor

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the anchor, instead of a box around it. |

### PopoverClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the button that closes, instead of a plain button around it. |

### PopoverContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"bottom"` | The side of the control it opens on. It takes the other side when this one has too little room. |
| `align` | `'start' \| 'center' \| 'end'` | `"center"` | Which edge of the control it lines up with. It slides along it to stay on the screen. |
| `sideOffset` | `number` | `4` | The gap between the panel and its control, in pixels. |
| `onOpenAutoFocus` | `(event: Event) => void` |  | Called when the focus is about to go to the first control in the panel. Prevent it to put the focus elsewhere. |

<!-- options:end -->

How the parts fit:

- `Popover` is the root. Leave it alone to let it manage itself, or control it with `open` and `onOpenChange`.
- `PopoverTrigger` wraps the control that opens it. Use `asChild`.
- `PopoverContent` is the panel. `side` and `align` place it against the trigger. It takes the other side, or slides along the edge, to stay on the screen, and it follows its trigger when the page moves. `sideOffset` is the gap.
- `PopoverAnchor` places the panel against a different element than the trigger.
- `PopoverClose` wraps any control inside that should close the panel.

The panel has a small inset and no size of its own. Setting a width and padding with `className` is expected here; it is the one styling the panel leaves to you.

What it does by itself:

- **It opens** on a press, Enter or Space. The focus goes to the first control in it that is not a link, or to the panel.
- **It closes** on Escape, on a press outside, on a second press of its trigger, and when the focus leaves it, by Tab for example. A finger that scrolls does not close it.
- **One press closes one thing,** the upper one. With a menu, a list or a popover open over it, Escape and a press on an empty place close that, and the next one closes the popover. A press on a button, a link or a field outside does its work and closes all that the press is beside. So does one on anything with `role="button"`, `"link"` or the like, or with `tabIndex={0}`. A table row, a card or a drawing that has only a click handler counts as an empty place: its handler runs, and the popover stays. The calendar of a `DateField` in it closes first too, in a browser that knows the selector `:open`.
- **A popover that holds a `DropdownMenu`, a `Combobox`, a `DateField` or another `Popover` is closed by our code, not by the browser** (`popover="manual"`): the browser would close it together with what lies over it. One thing differs there: it stays when a popover of your own opens elsewhere without taking the focus. The way back of an Android phone closes it, as it closes the others. A field in it that uses Escape keeps the popover open by `preventDefault()` or `stopPropagation()`.
- **The focus goes back** to the trigger after Escape and after a button in the panel. After a press outside it stays where the person put it. In a dialog, a click on nothing gives it back to the trigger, because it would lie on the dialog and the Tab key would start at its top. A tap with a finger on nothing leaves it on the dialog.
- **When the control that has the focus in the panel goes away,** is hidden or is disabled, the focus goes to the panel, not to the page, and the next Tab goes on from where the control stood. A focus that your code sets in the same render comes first.
- **A row, a card or a section around the trigger** that can take the focus itself is a place like any other. The popover closes when the focus goes there, and a press on it keeps the focus there.
- **You may move the focus** in `onOpenChange`, when it tells you `false`. By then the focus is already back on the trigger. It stays where you put it.
- **If you keep it open,** by not changing `open`, the panel stays. After Escape or a press outside, the focus is on the trigger.
- **A trigger that is disabled or gone** cannot take the focus back. The row, the dialog or the panel around it gets it, if it can take it.
- **It stays inside the window.** A panel that is wider or taller than the room is cut to it and scrolls, and a very long word is broken. The words of a table stay whole. In a very low window it lies over its trigger. With `side="left"` or `"right"` and room on neither side, as on a phone, it goes below or above.
- **With a phone's keyboard up and a field in it being written in,** it stays in what is seen, also away from its trigger. A press where it stood a moment before does not close it.
- **It has the density** of the region its trigger is in, because it lies in the page right there.
- **In a dialog** means here: in a `Dialog`, or in the panel of another popover.
- **A dialog that opens beside it** closes it, and tells you `false`. One that you keep open comes back. It then lies over the dialog and is in its way, so close it when you open one. In Safari a `showModal()` of your own, on a `<dialog>` that is not a `Dialog`, closes it without telling anybody.
- **Open from the start in a `Dialog` that is open from the start,** both are shown, and the focus is in the popover. To keep the focus in the dialog, give its field `autoFocus` and prevent the event of `onOpenAutoFocus` on `PopoverContent`. With the second alone, the dialog takes the focus and the popover closes.
- **A `Dialog` written in the panel stays.** The popover stays open under it, and closing the dialog gives the focus back to its button, or to the popover's trigger if that button has gone. Such a dialog lies in the panel in the page: it has the density and the theme of that place. In a form, its fields and buttons do not belong to the form around the popover. Closing the popover takes the dialog with it.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A filter panel with three checkboxes and an Apply button |

The sample shows a button; the panel opens when it is pressed.

## Rules

1. **The trigger is a real control,** a `Button` through `asChild`, so the keyboard can open the panel.
2. **Keep the panel small.** If it needs a title, several sections or a scroll bar, it is a `Dialog`.
3. **Apply changes as they are made, or give one clear Apply button.** Do not leave the person guessing whether closing the panel saved anything.
4. **Give the panel a width and padding with `className`,** such as `w-56 p-3`. Change nothing else about its look. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
5. **Give the panel a name** with `aria-label` on `PopoverContent`. A screen reader calls it a dialog, and a dialog without a name says nothing.
6. **Do not put a `Popover` inside a paragraph.** The panel lies in the page beside its trigger, and a paragraph cannot hold it. For the same reason, space a row that holds one with `gap`, not with `space-x`, and expect the fields in the panel to belong to the form around it.
