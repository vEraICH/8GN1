# Dialog

## Purpose

Shows a window over the page for one focused task or one whole record, and holds the person there until they finish or dismiss it.

## Use when

- A short task needs the person's full attention and must be finished or cancelled: create something with one or two fields, rename, pick an option.
- The person opens one item to read or edit all of it without leaving the list behind it: a task, a document, a detailed form. That is `size="lg"`.

## Do not use when

- You are asking "are you sure?" before one action. Use `ConfirmDialog`, which is this dialog already laid out.
- The content is a small panel tied to the control that opened it, and the page behind can stay usable. Use `Popover`.
- The content deserves its own address that can be shared or bookmarked. Make it a page.
- You are telling the person something happened. Use a toast.

## Options

<!-- options:start -->

### Dialog

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `open` | `boolean` |  | Whether the dialog is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` | `false` | Whether it is open at first, when `Dialog` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when a person opens or closes it. |

### DialogTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the trigger, instead of a plain button around it. |

### DialogClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the button that closes, instead of a plain button around it. |

### DialogContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` | How wide it may be. `sm` for a short question or one field, `md` for one focused task, `lg` for a whole record. `lg` has a close button in its corner. |
| `closeLabel` | `string` | `"Close"` | What a screen reader calls the close button of `lg`. |
| `onEscapeKeyDown` | `(event: KeyboardEvent) => void` |  | Called when the Escape key is about to close it. Prevent the event to keep it open. |
| `onOpenAutoFocus` | `(event: Event) => void` |  | Called when the focus is about to go to the first control in it. Prevent the event to put the focus elsewhere. |
| `onCloseAutoFocus` | `(event: Event) => void` |  | Called when it has closed and the focus is about to go back. Prevent the event to put the focus elsewhere. |

### DialogHeader

No options of its own. It accepts the attributes of the element it renders.

### DialogBody

No options of its own. It accepts the attributes of the element it renders.

### DialogTitle

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the title, instead of a heading around it. |

### DialogDescription

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the description, instead of a paragraph around it. A list needs it. |

### DialogFooter

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

## Composition

```
Dialog
├── DialogTrigger              the button that opens it, one or none, with `asChild`
└── DialogContent              the window, one
    ├── DialogHeader           the head, one
    │   ├── DialogTitle        its name, one, always
    │   └── DialogDescription  a sentence more, one or none
    ├── DialogBody             what is between head and buttons, one; may be left out of a small dialog
    └── DialogFooter           the buttons, one or none
        └── DialogClose        a button that closes, with `asChild`
```

How the parts fit:

- `Dialog` is the root. Leave it alone to let it manage itself, or control it with `open` and `onOpenChange`. When you control it, you may refuse to close.
- `DialogTrigger` wraps the control that opens it. Use `asChild` so your own `Button` is the trigger.
- `DialogContent` is the window. It puts itself over the page with a dimmed backdrop, wherever you write it. On a phone every size takes the width of the screen, less a margin.
- `DialogHeader` holds `DialogTitle` and `DialogDescription`.
- `DialogBody` holds everything between the header and the footer. It takes the room that is left and scrolls inside itself, so header and footer stay in view. You write no class on it: it has the dialog's room at the sides, and 3 steps between one thing and the next (13.125 pixels comfortable, 11.25 compact).
- `DialogFooter` holds the actions, right-aligned, under a line that it draws itself. When they do not fit in one row, as with large text on a phone, they go onto a second one, in the order you write them. A long text beside them, such as the label of a checkbox, gets `flex-1`, or it takes a row of its own.
- `DialogClose` wraps any control that should close the dialog. Use `asChild` here too.

Which size:

| `size` | For | Width at most |
| --- | --- | --- |
| `sm` | A short question, or one field | 420 pixels comfortable, 360 compact |
| `md` | One focused task | 490 pixels comfortable, 420 compact |
| `lg` | A whole record or long content | 1100 pixels, and 88% of the height of the screen |

Without a `DialogBody`, `sm` and `md` scroll as a whole, and `lg` does not scroll at all (rule 8). `lg` has a close button in its corner. `closeLabel` is what a screen reader calls that button.

What it does by itself:

- **It closes** on Escape, on a press on the backdrop, and with the back gesture of an Android phone. Each calls `onOpenChange(false)`. What is open in it, a menu or a popover, closes first. So does the calendar of a `DateField`, in a browser that knows the selector `:open`.
- **What closed it** is not told: the backdrop, the close button of `lg` and `DialogClose` all come as the same `onOpenChange(false)`. So "only the close button closes it" cannot be built. If work would be lost, leave `open` as it is and ask with a `ConfirmDialog`. For Escape alone, prevent the event of `onEscapeKeyDown`.
- **The body** is reached with the Tab key while it can scroll, and then shows the focus ring inside its edge. A screen reader calls it a group with the dialog's title. While it cannot scroll, it is no stop and has no role.
- **Where there is very little room,** so little that header and footer would leave the body less than about six lines of text are high, the whole window scrolls instead of the body.
- **What stands around the body,** such as a `<form>` around header, body and footer, takes no box of its own: what you give it as layout or looks has no effect. A `ref` that measures it gets nothing. To hide it, with a step that is not its turn, use the `hidden` attribute or the class `hidden`; a class such as `max-sm:hidden` does not hide it.
- **The focus** goes to the first field or button in it, not to the close button of `lg`, and back to where it was when it closes. A field with `autoFocus` keeps it. When the first one could only be seen by scrolling, the focus goes to the `DialogBody` that scrolls, or else to the window itself, so that the person starts at the top. With only text in a `DialogBody` that scrolls, and no field or button of yours, the focus goes to that body, in `lg` too. A `Popover` in it that is open from the start takes it, and `onOpenAutoFocus` is not called. To choose yourself, prevent the event of `onOpenAutoFocus` or `onCloseAutoFocus` and focus what you want. Focus that your code moves right after closing does not arrive: everything beside the dialog is dead until it has gone.
- **When the control that has the focus goes away,** is hidden or is disabled while the dialog is open, the focus goes to the dialog itself, and not to the page: a button that deletes its own row, a step that is replaced, a button that is disabled while it saves. A screen reader says the dialog's name, nothing is pressed, and the next Tab goes on from where the control stood. To put the focus somewhere else, do it in the same render or in an effect of it: yours comes first, and only yours is heard. It does not move back by itself when a disabled button is enabled again.
- **A part that may load slowly,** such as a `React.lazy` tab, gets a `Suspense` of its own with something to see. Without one the window stays as it was and nothing in it can be used until the part has come. A second dialog that is open and written inside this one goes away meanwhile, and what was typed in it is lost.
- **The page behind** cannot be pressed or scrolled by a person. Your code may move it, and it stays there.
- **What lies beside it in the page is under it,** whatever its `z-index`. A list or a toast that another library puts at the end of `body` is not seen and cannot be pressed. Let that library draw into the dialog.
- **In a browser without the popover feature,** Safari 16 for example, a tooltip or a hover card in a dialog lies under it and is not seen, and one press on the backdrop closes an open menu and the dialog together.
- **A phone's keyboard** does not cover it: it moves up and becomes lower. The field in use is brought into sight when the keyboard comes. When the keyboard grows later, the dialog scrolls to it only if it was in sight: a person who has scrolled away is left where they are.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A title, a description and two actions |
| `withForm` | A dialog holding a short form |
| `record` | The large size: a header, a body that scrolls and a footer |

Each sample shows a button; the dialog opens when it is pressed.

## Rules

1. **Every dialog has a `DialogTitle`.** It is what a screen reader announces when the dialog opens. If the design shows no title, still include one and hide it visually.
2. **Put the main action last in `DialogFooter`,** with Cancel before it. Cancel is `variant="ghost"`. A single button that only closes, such as "Done" inside `DialogClose` on a record that was only read, needs no Cancel: there is nothing to cancel.
3. **One main action.** Follow `Button`'s rule: at most one primary button.
4. **Escape and a press outside close the dialog.** Do not disable that unless work would be lost; if work would be lost, ask before closing.
5. **Do not open a dialog from inside a dialog.** Replace the content, or finish the first task first. A `ConfirmDialog` over a dialog is the one exception.
6. **Do not set a height or a width.** `size` is the only way to choose a width. A dialog taller than the screen scrolls inside itself, so its footer stays reachable on a phone. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
7. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
8. **What is between the header and the footer stands in one `DialogBody`.** Then the header and the footer stay in view, and you write no class for it. Put no `overflow`, `min-h-0` or `flex-1` on a child of `DialogContent`. A small dialog with one line of text may do without it.
9. **Give `sm` and `md` a button that closes.** Escape and a press outside close them too, but a person on a phone needs a button. `lg` has its own: do not add a second one in the corner.
