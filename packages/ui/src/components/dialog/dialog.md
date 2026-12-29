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
    ├── your content
    └── DialogFooter           the buttons, one or none
        └── DialogClose        a button that closes, with `asChild`
```

How the parts fit:

- `Dialog` is the root. Leave it alone to let it manage itself, or control it with `open` and `onOpenChange`. When you control it, you may refuse to close.
- `DialogTrigger` wraps the control that opens it. Use `asChild` so your own `Button` is the trigger.
- `DialogContent` is the window. It puts itself over the page with a dimmed backdrop, wherever you write it. On a phone every size takes the width of the screen, less a margin.
- `DialogHeader` holds `DialogTitle` and `DialogDescription`.
- `DialogFooter` holds the actions, right-aligned, under a line that it draws itself.
- `DialogClose` wraps any control that should close the dialog. Use `asChild` here too.

Which size:

| `size` | For | Width at most |
| --- | --- | --- |
| `sm` | A short question, or one field | 360 pixels compact, 420 comfortable |
| `md` | One focused task | 420 pixels compact, 490 comfortable |
| `lg` | A whole record or long content | 1100 pixels, and 88% of the height of the screen |

`sm` and `md` scroll as a whole. `lg` is a column that does not scroll by itself: put a part in it that does (rule 8). `lg` has a close button in its corner. `closeLabel` is what a screen reader calls that button.

What it does by itself:

- **It closes** on Escape, on a press on the backdrop, and with the back gesture of an Android phone. Each calls `onOpenChange(false)`. What is open in it, a menu or a popover, closes first.
- **What closed it** is not told: the backdrop, the close button of `lg` and `DialogClose` all come as the same `onOpenChange(false)`. So "only the close button closes it" cannot be built. If work would be lost, leave `open` as it is and ask with a `ConfirmDialog`. For Escape alone, prevent the event of `onEscapeKeyDown`.
- **The focus** goes to the first field or button in it, not to the close button of `lg`, and back to where it was when it closes. A field with `autoFocus` keeps it. To choose yourself, prevent the event of `onOpenAutoFocus` or `onCloseAutoFocus` and focus what you want. Focus that your code moves right after closing does not arrive: everything beside the dialog is dead until it has gone.
- **The page behind** cannot be pressed or scrolled by a person. Your code may move it, and it stays there.
- **What lies beside it in the page is under it,** whatever its `z-index`. A list or a toast that another library puts at the end of `body` is not seen and cannot be pressed. Let that library draw into the dialog.
- **In a browser without the popover feature,** Safari 16 for example, a tooltip or a hover card in a dialog lies under it and is not seen, and one press on the backdrop closes an open menu and the dialog together.
- **A phone's keyboard** does not cover it: it moves up and becomes lower.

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
8. **In `size="lg"`, make the body scroll, not the window.** Put `min-h-0 flex-1 overflow-y-auto` on the body, so the header and the footer stay in place.
9. **Give `sm` and `md` a button that closes.** Escape and a press outside close them too, but a person on a phone needs a button. `lg` has its own: do not add a second one in the corner.
